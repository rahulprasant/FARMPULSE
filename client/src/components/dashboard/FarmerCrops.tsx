import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Loader2, Leaf, Droplets, AlertCircle, CheckCircle2, Trash2, Edit2, TrendingUp, Cloud, Bug, Thermometer, Calendar, Activity, BarChart3, Brain } from "lucide-react";
import { aiAPI, handleAPIError } from "@/lib/api";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/AuthContext";

interface Crop {
  id: number;
  name: string;
  area: number;
  status: string;
  plantingDate: string | null;
  expectedHarvest: string | null;
}

interface CropDetail extends Crop {
  daysElapsed?: number;
  daysRemaining?: number;
  growthPercentage?: number;
  estimatedYield?: number;
  healthScore?: number;
  notes?: string;
  variety?: string;
  soilType?: string;
  irrigationSchedule?: string;
  fertilizerUsed?: string;
  pestControl?: string;
}

export function FarmerCrops() {
  console.log('[FarmerCrops] Component rendering');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { apiClient } = useAuth();
  const [showAddCrop, setShowAddCrop] = useState(false);
  const [showCropDetails, setShowCropDetails] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState<CropDetail | null>(null);
  const [newCrop, setNewCrop] = useState({ 
    cropName: '', 
    variety: '',
    areaPlanted: 0, 
    plantingDate: '', 
    expectedHarvest: '' 
  });
  const [isHarvestAISuggesting, setIsHarvestAISuggesting] = useState(false);
  const [harvestAISuggestion, setHarvestAISuggestion] = useState('');
  const [manualHarvestOverride, setManualHarvestOverride] = useState(false);
  const suggestionKeyRef = useRef('');

  const addDaysToIsoDate = (isoDate: string, days: number) => {
    const dt = new Date(`${isoDate}T00:00:00`);
    dt.setDate(dt.getDate() + days);
    return dt.toISOString().slice(0, 10);
  };

  const getFallbackHarvestDays = (cropName: string) => {
    const name = cropName.toLowerCase();
    if (name.includes('coconut')) return 1460;
    if (name.includes('arecanut') || name.includes('areca')) return 1825;
    if (name.includes('coffee')) return 1095;
    if (name.includes('tea')) return 1095;
    if (name.includes('cocoa')) return 1095;
    if (name.includes('mango')) return 1460;
    if (name.includes('guava')) return 730;
    if (name.includes('banana')) return 360;
    if (name.includes('papaya')) return 270;
    if (name.includes('paddy') || name.includes('rice')) return 135;
    if (name.includes('wheat')) return 125;
    if (name.includes('maize') || name.includes('corn')) return 105;
    if (name.includes('cotton')) return 165;
    if (name.includes('sugarcane')) return 320;
    if (name.includes('tomato')) return 90;
    if (name.includes('onion')) return 130;
    if (name.includes('chilli') || name.includes('chili')) return 100;
    if (name.includes('potato')) return 110;
    if (name.includes('groundnut') || name.includes('peanut')) return 120;
    return 120;
  };

  const getMinAllowedHarvestDays = (cropName: string) => {
    const name = cropName.toLowerCase();
    if (name.includes('coconut')) return 1000;
    if (name.includes('arecanut') || name.includes('areca')) return 1200;
    if (name.includes('coffee') || name.includes('tea') || name.includes('cocoa')) return 700;
    if (name.includes('mango')) return 900;
    if (name.includes('guava')) return 365;
    if (name.includes('banana')) return 240;
    if (name.includes('papaya')) return 180;
    return 45;
  };

  const getAIHarvestDays = async (cropName: string) => {
    try {
      const response = await aiAPI.chat([
        {
          role: 'system',
          content:
            'You are an agriculture assistant. Respond only JSON like {"harvestDays":120,"confidence":"high"}. harvestDays must be integer days from planting to expected harvest for Indian conditions.',
        },
        {
          role: 'user',
          content: `Crop: ${cropName}. Return only JSON.`,
        },
      ]);

      const raw = String(response?.data?.response || '').trim();
      const jsonTextMatch = raw.match(/\{[\s\S]*\}/);
      const candidate = jsonTextMatch ? jsonTextMatch[0] : raw;
      const parsed = JSON.parse(candidate);
      const days = Number(parsed?.harvestDays);
      const minDays = getMinAllowedHarvestDays(cropName);
      if (Number.isFinite(days) && days >= minDays && days < 2500) {
        return Math.round(days);
      }
    } catch {
      // Fall back to static cycle days when AI is unavailable.
    }
    return getFallbackHarvestDays(cropName);
  };

  useEffect(() => {
    const cropName = newCrop.cropName.trim();
    const plantingDate = newCrop.plantingDate;
    if (!cropName || !plantingDate || manualHarvestOverride) return;

    const key = `${cropName.toLowerCase()}|${plantingDate}`;
    if (suggestionKeyRef.current === key) return;
    suggestionKeyRef.current = key;

    let cancelled = false;

    const suggest = async () => {
      setIsHarvestAISuggesting(true);
      const days = await getAIHarvestDays(cropName);
      if (cancelled) return;

      const suggestedDate = addDaysToIsoDate(plantingDate, days);
      setNewCrop((prev) => {
        if (prev.cropName.trim() !== cropName || prev.plantingDate !== plantingDate) return prev;
        return { ...prev, expectedHarvest: suggestedDate };
      });
      setHarvestAISuggestion(`AI suggestion: harvest in ~${days} days (${suggestedDate}).`);
      setIsHarvestAISuggesting(false);
    };

    suggest();

    return () => {
      cancelled = true;
    };
  }, [newCrop.cropName, newCrop.plantingDate, manualHarvestOverride]);

  const handleCropNameChange = (value: string) => {
    setManualHarvestOverride(false);
    setHarvestAISuggestion('');
    suggestionKeyRef.current = '';
    setNewCrop((prev) => ({ ...prev, cropName: value }));
  };

  const handlePlantingDateChange = (value: string) => {
    setManualHarvestOverride(false);
    setHarvestAISuggestion('');
    suggestionKeyRef.current = '';
    setNewCrop((prev) => ({ ...prev, plantingDate: value }));
  };

  const handleExpectedHarvestChange = (value: string) => {
    setManualHarvestOverride(true);
    setHarvestAISuggestion('Manual harvest date selected.');
    setNewCrop((prev) => ({ ...prev, expectedHarvest: value }));
  };

  // Fetch crops
  const { data: crops = [], isLoading, error } = useQuery({
    queryKey: ['farmer-crops'],
    queryFn: async () => {
      console.log('[FarmerCrops] Fetching crops...');
      const response = await apiClient.get('/api/farmer/crops');
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('[FarmerCrops] API error:', errorData);
        throw new Error(errorData.message || 'Failed to fetch crops');
      }
      
      const data = await response.json();
      console.log('[FarmerCrops] Crops fetched:', data);
      
      // Ensure we always return an array
      if (!Array.isArray(data)) {
        console.error('[FarmerCrops] Invalid data format:', data);
        return [];
      }
      
      return data as Crop[];
    },
    staleTime: 3 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });

  // Add crop mutation
  const addCropMutation = useMutation({
    mutationFn: async (cropData: typeof newCrop) => {
      const response = await apiClient.post('/api/farmer/crops', {
        cropName: cropData.cropName,
        variety: cropData.variety || undefined,
        areaPlanted: cropData.areaPlanted,
        sowingDate: cropData.plantingDate,
        plantingDate: cropData.plantingDate,
        expectedHarvest: cropData.expectedHarvest || undefined,
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['farmer-crops'] });
      queryClient.invalidateQueries({ queryKey: ['farmer-stats'] });
      setNewCrop({ cropName: '', variety: '', areaPlanted: 0, plantingDate: '', expectedHarvest: '' });
      setManualHarvestOverride(false);
      setHarvestAISuggestion('');
      suggestionKeyRef.current = '';
      setShowAddCrop(false);
      toast({
        title: "Success",
        description: "Crop added successfully",
      });
    },
    onError: (error: any) => {
      const errorMessage = handleAPIError(error);
      toast({
        title: "Error",
        description: errorMessage.message || "Failed to add crop",
        variant: "destructive",
      });
    },
  });

  // Delete crop mutation
  const deleteCropMutation = useMutation({
    mutationFn: async (cropId: number) => {
      const response = await apiClient.delete(`/api/farmer/crops/${cropId}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to delete crop (${response.status})`);
      }
      return await response.json().catch(() => ({ message: 'Crop deleted successfully' }));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['farmer-crops'] });
      queryClient.invalidateQueries({ queryKey: ['farmer-stats'] });
      setShowCropDetails(false);
      setSelectedCrop(null);
      toast({
        title: "Success",
        description: "Crop deleted successfully",
      });
    },
    onError: (error: any) => {
      const errorMessage = handleAPIError(error);
      toast({
        title: "Error",
        description: errorMessage.message || "Failed to delete crop",
        variant: "destructive",
      });
    },
  });

  const handleAddCrop = () => {
    if (!newCrop.cropName || !newCrop.areaPlanted || !newCrop.plantingDate) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    addCropMutation.mutate(newCrop);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'growing':
        return 'bg-green-100 text-green-800';
      case 'harvested':
        return 'bg-blue-100 text-blue-800';
      case 'sowing':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'growing':
        return <Leaf className="h-4 w-4" />;
      case 'harvested':
        return <CheckCircle2 className="h-4 w-4" />;
      case 'sowing':
        return <Droplets className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const calculateDaysRemaining = (harvestDate: string | null): number | null => {
    if (!harvestDate) return null;
    const diff = new Date(harvestDate).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const calculateDaysElapsed = (plantingDate: string | null): number => {
    if (!plantingDate) return 0;
    const diff = Date.now() - new Date(plantingDate).getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const calculateGrowthPercentage = (plantingDate: string | null, harvestDate: string | null): number => {
    if (!plantingDate || !harvestDate) return 0;
    const totalDays = new Date(harvestDate).getTime() - new Date(plantingDate).getTime();
    const elapsedDays = Date.now() - new Date(plantingDate).getTime();
    return Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100));
  };

  const getHealthScore = (crop: Crop): number => {
    // Mock health score calculation based on various factors
    const baseScore = 85;
    const randomVariation = Math.floor(Math.random() * 15);
    return Math.min(100, baseScore + randomVariation);
  };

  const getGrowthStage = (percentage: number): string => {
    if (percentage < 25) return "Germination";
    if (percentage < 50) return "Vegetative Growth";
    if (percentage < 75) return "Flowering";
    if (percentage < 95) return "Fruit Development";
    return "Maturation";
  };

  const handleCropClick = (crop: Crop) => {
    const daysElapsed = calculateDaysElapsed(crop.plantingDate);
    const daysRemaining = calculateDaysRemaining(crop.expectedHarvest);
    const growthPercentage = calculateGrowthPercentage(crop.plantingDate, crop.expectedHarvest);
    const healthScore = getHealthScore(crop);
    const estimatedYield = crop.area * (2.5 + Math.random() * 1.5); // Mock yield calculation

    setSelectedCrop({
      ...crop,
      daysElapsed,
      daysRemaining: daysRemaining || 0,
      growthPercentage,
      healthScore,
      estimatedYield,
      variety: "Premium Variety",
      soilType: "Loamy",
      irrigationSchedule: "Every 3 days",
      fertilizerUsed: "NPK 10-26-26",
      pestControl: "Integrated Pest Management"
    });
    setShowCropDetails(true);
  };

  if (isLoading) {
    console.log('[FarmerCrops] Loading state');
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading your crops...</span>
      </div>
    );
  }

  if (error) {
    console.error('[FarmerCrops] Error state:', error);
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-destructive" />
          <h3 className="text-lg font-semibold mb-2">Failed to load crops</h3>
          <p className="text-muted-foreground">{error instanceof Error ? error.message : 'An error occurred'}</p>
        </div>
      </div>
    );
  }

  console.log('[FarmerCrops] Rendering with crops:', crops);
  
  // Safety check - ensure crops is an array
  const safeCrops = Array.isArray(crops) ? crops : [];
  console.log('[FarmerCrops] safeCrops length:', safeCrops.length);
  
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="p-6 bg-blue-50 border-l-4 border-blue-500 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Leaf className="h-10 w-10 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-blue-900">MY CROPS MODULE</h1>
              <p className="text-blue-700 mt-1">
                Manage and track your crop cultivation - Add, Edit, Delete crops
              </p>
            </div>
          </div>
          <Dialog open={showAddCrop} onOpenChange={setShowAddCrop}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add New Crop
              </Button>
            </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Crop</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Crop Name *</Label>
                <Input 
                  value={newCrop.cropName}
                  onChange={e => handleCropNameChange(e.target.value)}
                  placeholder="e.g., Wheat, Rice, Cotton"
                />
              </div>
              <div>
                <Label>Variety</Label>
                <Input 
                  value={newCrop.variety}
                  onChange={e => setNewCrop({...newCrop, variety: e.target.value})}
                  placeholder="e.g., Basmati, HD-2967"
                />
              </div>
              <div>
                <Label>Area Planted (acres) *</Label>
                <Input 
                  type="number"
                  value={newCrop.areaPlanted}
                  onChange={e => setNewCrop({...newCrop, areaPlanted: parseFloat(e.target.value) || 0})}
                  placeholder="Enter area in acres"
                />
              </div>
              <div>
                <Label>Planting Date *</Label>
                <Input 
                  type="date"
                  value={newCrop.plantingDate}
                  onChange={e => handlePlantingDateChange(e.target.value)}
                />
              </div>
              <div>
                <Label>Expected Harvest Date</Label>
                <Input 
                  type="date"
                  value={newCrop.expectedHarvest}
                  onChange={e => handleExpectedHarvestChange(e.target.value)}
                />
                {isHarvestAISuggesting ? (
                  <p className="text-xs text-muted-foreground mt-1">AI is estimating harvest date...</p>
                ) : harvestAISuggestion ? (
                  <p className="text-xs text-muted-foreground mt-1">{harvestAISuggestion}</p>
                ) : null}
              </div>
              <Button 
                onClick={handleAddCrop} 
                disabled={addCropMutation.isPending}
                className="w-full"
              >
                {addCropMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding...
                  </>
                ) : (
                  'Add Crop'
                )}
              </Button>
            </div>
          </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Crop data and add form kept on this page */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Add Crop (inline)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Crop Name *</Label>
              <Input 
                value={newCrop.cropName}
                onChange={e => handleCropNameChange(e.target.value)}
                placeholder="e.g., Wheat, Rice, Cotton"
              />
            </div>
            <div>
              <Label>Variety</Label>
              <Input 
                value={newCrop.variety}
                onChange={e => setNewCrop({...newCrop, variety: e.target.value})}
                placeholder="e.g., Basmati, HD-2967"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Area (acres) *</Label>
                <Input 
                  type="number"
                  value={newCrop.areaPlanted}
                  onChange={e => setNewCrop({...newCrop, areaPlanted: parseFloat(e.target.value) || 0})}
                  placeholder="Area"
                />
              </div>
              <div>
                <Label>Planting Date *</Label>
                <Input 
                  type="date"
                  value={newCrop.plantingDate}
                  onChange={e => handlePlantingDateChange(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label>Expected Harvest</Label>
              <Input 
                type="date"
                value={newCrop.expectedHarvest}
                onChange={e => handleExpectedHarvestChange(e.target.value)}
              />
              {isHarvestAISuggesting ? (
                <p className="text-xs text-muted-foreground mt-1">AI is estimating harvest date...</p>
              ) : harvestAISuggestion ? (
                <p className="text-xs text-muted-foreground mt-1">{harvestAISuggestion}</p>
              ) : null}
            </div>
            <Button 
              onClick={handleAddCrop} 
              disabled={addCropMutation.isPending}
              className="w-full"
            >
              {addCropMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : (
                'Add Crop'
              )}
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Crop Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {safeCrops.length === 0 ? (
              <div className="text-center py-8">
                <Leaf className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No crops yet</h3>
                <p className="text-muted-foreground mb-4">
                  Add your crops to see them listed here.
                </p>
                <Button onClick={() => setShowAddCrop(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Open Add Crop Dialog
                </Button>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {safeCrops.map((crop) => {
                  const daysRemaining = calculateDaysRemaining(crop.expectedHarvest);
                  const growthPercentage = calculateGrowthPercentage(crop.plantingDate, crop.expectedHarvest);
                  return (
                    <Card 
                      key={crop.id} 
                      className="cursor-pointer hover:shadow-lg transition-all hover:border-primary"
                      onClick={() => handleCropClick(crop)}
                    >
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            {getStatusIcon(crop.status)}
                            {crop.name}
                          </span>
                          <Badge className={getStatusColor(crop.status)}>
                            {crop.status}
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3 text-sm">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <p className="text-muted-foreground">Area</p>
                            <p className="font-semibold">{crop.area} acres</p>
                          </div>
                          {daysRemaining !== null && (
                            <div>
                              <p className="text-muted-foreground">Days to Harvest</p>
                              <p className="font-semibold">{daysRemaining > 0 ? daysRemaining : 'Ready'}</p>
                            </div>
                          )}
                        </div>
                        {crop.plantingDate && (
                          <div>
                            <p className="text-muted-foreground">Planted on</p>
                            <p>{new Date(crop.plantingDate).toLocaleDateString()}</p>
                          </div>
                        )}
                        {crop.expectedHarvest && growthPercentage > 0 && (
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span>Growth Progress</span>
                              <span className="text-muted-foreground">
                                {Math.round(growthPercentage)}%
                              </span>
                            </div>
                            <Progress value={growthPercentage} />
                          </div>
                        )}
                        <div className="pt-2 border-t">
                          <p className="text-xs text-primary font-medium">Click to view detailed analytics →</p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Crop Details Dialog */}
      {selectedCrop && (
        <Dialog open={showCropDetails} onOpenChange={setShowCropDetails}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between text-2xl">
                <span className="flex items-center gap-3">
                  {getStatusIcon(selectedCrop.status)}
                  <div>
                    <div>{selectedCrop.name}</div>
                    {selectedCrop.variety && (
                      <div className="text-sm font-normal text-muted-foreground">{selectedCrop.variety}</div>
                    )}
                  </div>
                </span>
                <Badge className={getStatusColor(selectedCrop.status)}>
                  {selectedCrop.status}
                </Badge>
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6 py-4">
              {/* Key Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="bg-green-50">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <Activity className="h-8 w-8 mx-auto mb-2 text-green-600" />
                      <p className="text-sm text-muted-foreground">Health Score</p>
                      <p className="text-3xl font-bold text-green-600">{selectedCrop.healthScore}%</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-blue-50">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <BarChart3 className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                      <p className="text-sm text-muted-foreground">Growth Stage</p>
                      <p className="text-lg font-bold text-blue-600">
                        {getGrowthStage(selectedCrop.growthPercentage || 0)}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-amber-50">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <TrendingUp className="h-8 w-8 mx-auto mb-2 text-amber-600" />
                      <p className="text-sm text-muted-foreground">Est. Yield</p>
                      <p className="text-3xl font-bold text-amber-600">
                        {selectedCrop.estimatedYield?.toFixed(1)}
                      </p>
                      <p className="text-xs text-muted-foreground">tons</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-purple-50">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <Calendar className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                      <p className="text-sm text-muted-foreground">Days Remaining</p>
                      <p className="text-3xl font-bold text-purple-600">
                        {selectedCrop.daysRemaining || 0}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Growth Progress */}
              {selectedCrop.growthPercentage !== undefined && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Leaf className="h-5 w-5 text-green-600" />
                      Growth Progress
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="font-medium">Current Stage: {getGrowthStage(selectedCrop.growthPercentage)}</span>
                        <span className="text-muted-foreground">{Math.round(selectedCrop.growthPercentage)}%</span>
                      </div>
                      <Progress value={selectedCrop.growthPercentage} className="h-3" />
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Days Elapsed</p>
                        <p className="font-semibold text-lg">{selectedCrop.daysElapsed} days</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Days Until Harvest</p>
                        <p className="font-semibold text-lg">{selectedCrop.daysRemaining} days</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Crop Details Grid */}
              <div className="grid md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Thermometer className="h-5 w-5 text-orange-600" />
                      Cultivation Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-muted-foreground">Area Planted</Label>
                        <p className="font-semibold">{selectedCrop.area} acres</p>
                      </div>
                      {selectedCrop.soilType && (
                        <div>
                          <Label className="text-muted-foreground">Soil Type</Label>
                          <p className="font-semibold">{selectedCrop.soilType}</p>
                        </div>
                      )}
                    </div>
                    {selectedCrop.plantingDate && (
                      <div>
                        <Label className="text-muted-foreground">Planting Date</Label>
                        <p className="font-semibold">{new Date(selectedCrop.plantingDate).toLocaleDateString()}</p>
                      </div>
                    )}
                    {selectedCrop.expectedHarvest && (
                      <div>
                        <Label className="text-muted-foreground">Expected Harvest</Label>
                        <p className="font-semibold">{new Date(selectedCrop.expectedHarvest).toLocaleDateString()}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Droplets className="h-5 w-5 text-blue-600" />
                      Management Practices
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {selectedCrop.irrigationSchedule && (
                      <div>
                        <Label className="text-muted-foreground">Irrigation</Label>
                        <p className="font-semibold">{selectedCrop.irrigationSchedule}</p>
                      </div>
                    )}
                    {selectedCrop.fertilizerUsed && (
                      <div>
                        <Label className="text-muted-foreground">Fertilizer</Label>
                        <p className="font-semibold">{selectedCrop.fertilizerUsed}</p>
                      </div>
                    )}
                    {selectedCrop.pestControl && (
                      <div>
                        <Label className="text-muted-foreground">Pest Control</Label>
                        <p className="font-semibold">{selectedCrop.pestControl}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Recommendations */}
              <Card className="bg-gradient-to-r from-green-50 to-blue-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5 text-primary" />
                    AI-Powered Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3 p-3 bg-white rounded-lg">
                      <Droplets className="h-5 w-5 text-blue-600 mt-0.5" />
                      <div>
                        <p className="font-medium">Irrigation Reminder</p>
                        <p className="text-sm text-muted-foreground">
                          Next irrigation scheduled in 2 days. Consider soil moisture levels.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 bg-white rounded-lg">
                      <Bug className="h-5 w-5 text-red-600 mt-0.5" />
                      <div>
                        <p className="font-medium">Pest Alert</p>
                        <p className="text-sm text-muted-foreground">
                          Low risk of pest infestation. Continue monitoring weekly.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 bg-white rounded-lg">
                      <Cloud className="h-5 w-5 text-gray-600 mt-0.5" />
                      <div>
                        <p className="font-medium">Weather Advisory</p>
                        <p className="text-sm text-muted-foreground">
                          Favorable weather conditions expected. Optimal for growth.
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {selectedCrop.notes && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Notes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{selectedCrop.notes}</p>
                  </CardContent>
                </Card>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setShowCropDetails(false)}
                  className="flex-1"
                >
                  Close
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => deleteCropMutation.mutate(selectedCrop.id)}
                  disabled={deleteCropMutation.isPending}
                  className="flex-1"
                >
                  {deleteCropMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete Crop
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
