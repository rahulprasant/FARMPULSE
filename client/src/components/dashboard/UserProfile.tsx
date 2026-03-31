import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { useLocation } from "wouter";
import { 
  User, Mail, Phone, MapPin, Calendar, Shield, 
  Edit2, Save, X, Lock, Trash2, Settings,
  Sprout, Truck, ShoppingCart, Building, FileText, Wallet, QrCode, Download, LifeBuoy
} from "lucide-react";
import { activityTracker } from "@/lib/activityTracker";
import { useAuth } from "@/lib/AuthContext";
import { profileAPI, api, handleAPIError } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import LocationInput from "@/components/LocationInput";

interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
  phone: string | null;
  location: string | null;
  locationLat: number | null;
  locationLng: number | null;
  avatarUrl: string | null;
  bio: string | null;
  companyName: string | null;
  gstin: string | null;
  farmSize: string | null;
  farmType: string | null;
  deliveryAddress: string | null;
  deliveryLat: number | null;
  deliveryLng: number | null;
  pickupAddress: string | null;
  pickupLat: number | null;
  pickupLng: number | null;
  upiId: string | null;
  preferences: Record<string, any>;
  createdAt: string | null;
  updatedAt: string | null;
  lastLogin: string | null;
  isVerified: boolean;
  stats?: {
    totalActivities: number;
    memberSince: string;
  };
}

export default function UserProfilePage() {
  const { user: authUser, refreshUser, updateUser } = useAuth();
  const [, setLocation] = useLocation();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editedProfile, setEditedProfile] = useState<Partial<UserProfile>>({});
  const { toast } = useToast();
  
  // Password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  // UPI QR code preview (distributor)
  const [upiQrCode, setUpiQrCode] = useState<string | null>(null);
  const [upiQrLoading, setUpiQrLoading] = useState(false);

  const normalizeAPIMessage = (error: unknown) => {
    const normalized = handleAPIError(error);
    if (typeof normalized === "string") return normalized;
    return normalized.message || "An unexpected error occurred";
  };

  useEffect(() => {
    fetchProfile();
    activityTracker.pageView('profile');
  }, []);

  // Fetch UPI QR code when profile loads and user is distributor/farmer with UPI ID
  useEffect(() => {
    if ((profile?.role === 'distributor' || profile?.role === 'farmer') && profile?.upiId) {
      fetchUpiQr();
    }
  }, [profile?.upiId]);

  const fetchUpiQr = async () => {
    setUpiQrLoading(true);
    try {
      const response = await api.get('/distributor/upi-qr');
      if (response.data?.qrCode) {
        setUpiQrCode(response.data.qrCode);
      }
    } catch (err) {
      console.error('Failed to load UPI QR:', err);
    } finally {
      setUpiQrLoading(false);
    }
  };

  const handleDownloadUpiQr = () => {
    if (!upiQrCode) return;
    const link = document.createElement('a');
    link.href = upiQrCode;
    link.download = `upi-qr-${profile?.name || 'seller'}.png`;
    link.click();
  };

  const fetchProfile = async () => {
    try {
      const response = await profileAPI.getProfile();
      setProfile(response.data);
      setEditedProfile(response.data);
    } catch (error) {
      const errorMessage = normalizeAPIMessage(error);
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError("");
    setSuccess("");
    
    try {
      // Send editedProfile directly — backend handles null values correctly
      console.log('[ProfileSave] pickupAddress:', editedProfile.pickupAddress, '| pickupLat:', editedProfile.pickupLat, '| pickupLng:', editedProfile.pickupLng);
      console.log('[ProfileSave] location:', editedProfile.location, '| locationLat:', editedProfile.locationLat, '| locationLng:', editedProfile.locationLng);
      console.log('[ProfileSave] Full editedProfile keys with pickup:', JSON.stringify({
        pickupAddress: editedProfile.pickupAddress,
        pickupLat: editedProfile.pickupLat,
        pickupLng: editedProfile.pickupLng,
        role: editedProfile.role,
      }));
      const response = await profileAPI.updateProfile(editedProfile as Parameters<typeof profileAPI.updateProfile>[0]);
      const data = response.data;
      console.log('[ProfileSave] API response user pickup:', JSON.stringify({
        pickupAddress: data.user?.pickupAddress,
        pickupLat: data.user?.pickupLat,
        pickupLng: data.user?.pickupLng,
      }));
      setProfile(data.user);
      setEditedProfile(data.user);
      if (data.user) {
        updateUser(data.user);
      }
      setSuccess("Profile updated successfully!");
      setIsEditing(false);
      activityTracker.log({ action: "update_profile" });
      await refreshUser();
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    } catch (error) {
      const errorMessage = normalizeAPIMessage(error);
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    setPasswordError("");
    setPasswordSuccess("");
    
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords don't match");
      return;
    }
    
    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      return;
    }
    
    try {
      await profileAPI.updatePassword(currentPassword, newPassword);
      setPasswordSuccess("Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({
        title: "Success",
        description: "Password changed successfully",
      });
    } catch (error) {
      const errorStr = normalizeAPIMessage(error);
      setPasswordError(errorStr);
      toast({
        title: "Error",
        description: errorStr,
        variant: "destructive",
      });
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'farmer': return <Sprout className="h-5 w-5" />;
      case 'distributor': return <Truck className="h-5 w-5" />;
      case 'consumer': return <ShoppingCart className="h-5 w-5" />;
      default: return <User className="h-5 w-5" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'farmer': return 'bg-green-100 text-green-700';
      case 'distributor': return 'bg-blue-100 text-blue-700';
      case 'consumer': return 'bg-orange-100 text-orange-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <User className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Unable to load profile</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">My Profile</h2>
          <p className="text-muted-foreground">Manage your account settings</p>
        </div>
        {!isEditing ? (
          <Button onClick={() => setIsEditing(true)}>
            <Edit2 className="h-4 w-4 mr-2" />
            Edit Profile
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { setIsEditing(false); setEditedProfile(profile); }}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              <Save className="h-4 w-4 mr-2" />
              {isSaving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        )}
      </div>

      {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>}
      {success && <div className="bg-green-50 text-green-600 p-3 rounded-lg text-sm">{success}</div>}

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-6">
          {/* Profile Card */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start gap-6">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={profile.avatarUrl || undefined} />
                  <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                    {profile.name?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1 space-y-4">
                  <div className="flex items-center gap-3">
                    <h3 className="text-2xl font-bold">{profile.name}</h3>
                    <Badge className={getRoleColor(profile.role)}>
                      {getRoleIcon(profile.role)}
                      <span className="ml-1 capitalize">{profile.role}</span>
                    </Badge>
                    {profile.isVerified && (
                      <Badge variant="outline" className="text-green-600 border-green-300">
                        <Shield className="h-3 w-3 mr-1" />
                        Verified
                      </Badge>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      {profile.email}
                    </div>
                    {profile.phone && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-4 w-4" />
                        {profile.phone}
                      </div>
                    )}
                    {profile.location && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        {profile.location}
                      </div>
                    )}
                    {profile.stats?.memberSince && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        Member since {profile.stats.memberSince}
                      </div>
                    )}
                  </div>
                  
                  {profile.bio && (
                    <p className="text-sm text-muted-foreground">{profile.bio}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Edit Form */}
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Update your personal details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input 
                    id="name" 
                    value={editedProfile.name || ''} 
                    onChange={(e) => setEditedProfile({...editedProfile, name: e.target.value})}
                    disabled={!isEditing}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={profile.email} disabled />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input 
                    id="phone" 
                    value={editedProfile.phone || ''} 
                    onChange={(e) => setEditedProfile({...editedProfile, phone: e.target.value})}
                    disabled={!isEditing}
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">
                    {profile.role === 'farmer' ? 'Farm / Pickup Location' : 
                     profile.role === 'distributor' ? 'Business / Warehouse Location' : 'Location'}
                  </Label>
                  {isEditing ? (
                    <LocationInput
                      value={editedProfile.location || ''}
                      onChange={(val) => setEditedProfile(prev => ({...prev, location: val}))}
                      onCoordsChange={(lat, lng) => setEditedProfile(prev => ({...prev, locationLat: lat, locationLng: lng}))}
                      lat={editedProfile.locationLat}
                      lng={editedProfile.locationLng}
                      placeholder={profile.role === 'farmer' ? 'Farm address — Village, District, State' : 
                                   profile.role === 'distributor' ? 'Warehouse / shop address' : 'City, State'}
                      mapLabel={profile.role === 'farmer' ? 'Set Farm Location on Map' : 
                               profile.role === 'distributor' ? 'Set Business Location on Map' : 'Set Location on Map'}
                      icon={profile.role === 'consumer' ? 'delivery' : 'pickup'}
                    />
                  ) : (
                    <Input
                      id="location"
                      value={editedProfile.location || ''}
                      disabled
                      placeholder="Not set"
                    />
                  )}
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea 
                  id="bio" 
                  value={editedProfile.bio || ''} 
                  onChange={(e) => setEditedProfile({...editedProfile, bio: e.target.value})}
                  disabled={!isEditing}
                  placeholder="Tell us about yourself..."
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Role-specific fields */}
          {profile.role === 'farmer' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sprout className="h-5 w-5 text-green-600" />
                  Farm Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="farmSize">Farm Size</Label>
                    <Input 
                      id="farmSize" 
                      value={editedProfile.farmSize || ''} 
                      onChange={(e) => setEditedProfile({...editedProfile, farmSize: e.target.value})}
                      disabled={!isEditing}
                      placeholder="e.g., 5 acres"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="farmType">Farm Type</Label>
                    <Input 
                      id="farmType" 
                      value={editedProfile.farmType || ''} 
                      onChange={(e) => setEditedProfile({...editedProfile, farmType: e.target.value})}
                      disabled={!isEditing}
                      placeholder="e.g., Organic, Mixed"
                    />
                  </div>
                </div>

                {/* UPI Payment Settings */}
                <Separator className="my-4" />
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-purple-600" />
                    <h4 className="font-semibold text-base">Payment Settings</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Set your UPI ID so you can receive payments directly from buyers.
                  </p>
                  <div className="space-y-2">
                    <Label htmlFor="farmerUpiId">UPI ID</Label>
                    <Input 
                      id="farmerUpiId" 
                      value={editedProfile.upiId || ''} 
                      onChange={(e) => setEditedProfile({...editedProfile, upiId: e.target.value})}
                      disabled={!isEditing}
                      placeholder="yourname@upi or 9876543210@ybl"
                    />
                    {editedProfile.upiId && (
                      <p className="text-xs text-green-600 flex items-center gap-1">
                        <Shield className="h-3 w-3" /> UPI ID is set — you can receive payments directly
                      </p>
                    )}
                    {!editedProfile.upiId && (
                      <p className="text-xs text-amber-600">
                        ⚠ No UPI ID set — you won't be able to receive direct payments
                      </p>
                    )}
                  </div>

                  {/* QR Code Preview */}
                  {profile.upiId && (
                    <div className="mt-4 p-4 bg-white border-2 border-dashed border-purple-200 rounded-xl">
                      <div className="flex items-center gap-2 mb-3">
                        <QrCode className="h-5 w-5 text-purple-600" />
                        <p className="font-semibold text-purple-800 text-sm">Your Payment QR Code</p>
                      </div>
                      <div className="flex flex-col items-center">
                        {upiQrLoading ? (
                          <div className="w-40 h-40 flex items-center justify-center bg-gray-50 rounded-lg">
                            <div className="animate-spin h-6 w-6 border-2 border-purple-600 border-t-transparent rounded-full" />
                          </div>
                        ) : upiQrCode ? (
                          <>
                            <div className="bg-white p-2 rounded-lg shadow-sm border">
                              <img src={upiQrCode} alt="Your UPI QR Code" className="w-40 h-40 object-contain" />
                            </div>
                            <Button variant="outline" size="sm" className="mt-2" onClick={handleDownloadUpiQr}>
                              <Download className="h-3 w-3 mr-1" /> Download QR
                            </Button>
                          </>
                        ) : (
                          <div className="w-40 h-40 flex flex-col items-center justify-center bg-gray-50 rounded-lg border">
                            <QrCode className="h-10 w-10 text-muted-foreground mb-1" />
                            <p className="text-xs text-muted-foreground">Save profile to generate QR</p>
                          </div>
                        )}
                        <p className="text-xs text-muted-foreground mt-2 text-center">
                          Buyers can scan this QR to pay you directly
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {profile.role === 'distributor' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5 text-blue-600" />
                  Business Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="companyName">Company Name</Label>
                    <Input 
                      id="companyName" 
                      value={editedProfile.companyName || ''} 
                      onChange={(e) => setEditedProfile({...editedProfile, companyName: e.target.value})}
                      disabled={!isEditing}
                      placeholder="Your company name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gstin">GSTIN</Label>
                    <Input 
                      id="gstin" 
                      value={editedProfile.gstin || ''} 
                      onChange={(e) => setEditedProfile({...editedProfile, gstin: e.target.value})}
                      disabled={!isEditing}
                      placeholder="22AAAAA0000A1Z5"
                    />
                  </div>
                </div>

                {/* UPI Payment Settings */}
                <Separator className="my-4" />
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-purple-600" />
                    <h4 className="font-semibold text-base">Payment Settings</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Set your UPI ID so consumers can pay you directly after you accept their orders.
                  </p>
                  <div className="space-y-2">
                    <Label htmlFor="upiId">UPI ID</Label>
                    <Input 
                      id="upiId" 
                      value={editedProfile.upiId || ''} 
                      onChange={(e) => setEditedProfile({...editedProfile, upiId: e.target.value})}
                      disabled={!isEditing}
                      placeholder="yourname@upi or 9876543210@ybl"
                    />
                    {editedProfile.upiId && (
                      <p className="text-xs text-green-600 flex items-center gap-1">
                        <Shield className="h-3 w-3" /> UPI ID is set — consumers can pay you directly
                      </p>
                    )}
                    {!editedProfile.upiId && (
                      <p className="text-xs text-amber-600">
                        ⚠ No UPI ID set — consumers won't be able to pay you
                      </p>
                    )}
                  </div>

                  {/* QR Code Preview */}
                  {profile.upiId && (
                    <div className="mt-4 p-4 bg-white border-2 border-dashed border-purple-200 rounded-xl">
                      <div className="flex items-center gap-2 mb-3">
                        <QrCode className="h-5 w-5 text-purple-600" />
                        <p className="font-semibold text-purple-800 text-sm">Your Payment QR Code</p>
                      </div>
                      <div className="flex flex-col items-center">
                        {upiQrLoading ? (
                          <div className="w-40 h-40 flex items-center justify-center bg-gray-50 rounded-lg">
                            <div className="animate-spin h-6 w-6 border-2 border-purple-600 border-t-transparent rounded-full" />
                          </div>
                        ) : upiQrCode ? (
                          <>
                            <div className="bg-white p-2 rounded-lg shadow-sm border">
                              <img src={upiQrCode} alt="Your UPI QR Code" className="w-40 h-40 object-contain" />
                            </div>
                            <Button variant="outline" size="sm" className="mt-2" onClick={handleDownloadUpiQr}>
                              <Download className="h-3 w-3 mr-1" /> Download QR
                            </Button>
                          </>
                        ) : (
                          <div className="w-40 h-40 flex flex-col items-center justify-center bg-gray-50 rounded-lg border">
                            <QrCode className="h-10 w-10 text-muted-foreground mb-1" />
                            <p className="text-xs text-muted-foreground">Save profile to generate QR</p>
                          </div>
                        )}
                        <p className="text-xs text-muted-foreground mt-2 text-center">
                          Consumers can scan this QR to pay you directly
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Pickup Location — for farmer & distributor */}
          {(profile.role === 'farmer' || profile.role === 'distributor') && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-emerald-600" />
                  Pickup Location
                </CardTitle>
                <CardDescription>
                  Set a dedicated pickup address for delivery partners. When an order is placed, this will be used as the default pickup location.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="pickupAddress">Pickup Address</Label>
                  {isEditing ? (
                    <LocationInput
                      value={editedProfile.pickupAddress || ''}
                      onChange={(val) => {
                        console.log('[Pickup onChange] val:', val);
                        setEditedProfile(prev => ({...prev, pickupAddress: val}));
                      }}
                      onCoordsChange={(lat, lng) => {
                        console.log('[Pickup onCoordsChange] lat:', lat, 'lng:', lng);
                        setEditedProfile(prev => ({...prev, pickupLat: lat, pickupLng: lng}));
                      }}
                      lat={editedProfile.pickupLat}
                      lng={editedProfile.pickupLng}
                      placeholder={profile.role === 'farmer' ? 'Farm gate / collection point address' : 'Warehouse / shop pickup address'}
                      mapLabel="Set Pickup Location on Map"
                      multiline
                      rows={3}
                      icon="pickup"
                    />
                  ) : (
                    <Textarea
                      id="pickupAddress"
                      value={editedProfile.pickupAddress || ''}
                      disabled
                      placeholder="Not set — click Edit to add your pickup address"
                      rows={3}
                    />
                  )}
                  <p className="text-xs text-muted-foreground">
                    {editedProfile.pickupAddress
                      ? '✅ This address will be automatically used as the pickup location for all new orders.'
                      : `⚠ No pickup address set — your ${profile.role === 'farmer' ? 'farm' : 'business'} location will be used as fallback.`}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {profile.role === 'consumer' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-orange-600" />
                  Delivery Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="deliveryAddress">Delivery Address</Label>
                  {isEditing ? (
                    <LocationInput
                      value={editedProfile.deliveryAddress || ''}
                      onChange={(val) => setEditedProfile(prev => ({...prev, deliveryAddress: val}))}
                      onCoordsChange={(lat, lng) => setEditedProfile(prev => ({...prev, deliveryLat: lat, deliveryLng: lng}))}
                      lat={editedProfile.deliveryLat}
                      lng={editedProfile.deliveryLng}
                      placeholder="Full delivery address — Street, City, PIN"
                      mapLabel="Set Delivery Location on Map"
                      multiline
                      rows={3}
                      icon="delivery"
                    />
                  ) : (
                    <Textarea
                      id="deliveryAddress"
                      value={editedProfile.deliveryAddress || ''}
                      disabled
                      placeholder="Not set — click Edit to add your delivery address"
                      rows={3}
                    />
                  )}
                  <p className="text-xs text-muted-foreground">
                    This address will be automatically used for all your orders.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LifeBuoy className="h-5 w-5 text-emerald-600" />
                Support Contact
              </CardTitle>
              <CardDescription>
                Need help with orders, payments, or account issues? Reach out to our support team.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm text-muted-foreground space-y-1">
                <p>1. Open Support and create a ticket for faster tracking.</p>
                <p>2. Our support team will reply in your ticket conversation.</p>
              </div>
              <Button onClick={() => setLocation('/support')} className="w-full sm:w-auto">
                <LifeBuoy className="h-4 w-4 mr-2" />
                Open Support Center
              </Button>
            </CardContent>
          </Card>

          {/* Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Account Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-2xl font-bold">{profile.stats?.totalActivities || 0}</p>
                  <p className="text-sm text-muted-foreground">Total Activities</p>
                </div>
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-2xl font-bold">{profile.stats?.memberSince || 'N/A'}</p>
                  <p className="text-sm text-muted-foreground">Member Since</p>
                </div>
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-2xl font-bold capitalize">{profile.role}</p>
                  <p className="text-sm text-muted-foreground">Account Type</p>
                </div>
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-2xl font-bold">{profile.isVerified ? 'Yes' : 'No'}</p>
                  <p className="text-sm text-muted-foreground">Verified</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Change Password
              </CardTitle>
              <CardDescription>Update your password regularly for security</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {passwordError && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{passwordError}</div>}
              {passwordSuccess && <div className="bg-green-50 text-green-600 p-3 rounded-lg text-sm">{passwordSuccess}</div>}
              
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input 
                  id="currentPassword" 
                  type="password" 
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">New Password</Label>
                <Input 
                  id="newPassword" 
                  type="password" 
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input 
                  id="confirmPassword" 
                  type="password" 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              <Button onClick={handlePasswordChange}>
                Update Password
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <Trash2 className="h-5 w-5" />
                Danger Zone
              </CardTitle>
              <CardDescription>Irreversible actions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 border border-red-200 rounded-lg bg-red-50">
                <h4 className="font-semibold text-red-700 mb-2">Delete Account</h4>
                <p className="text-sm text-red-600 mb-4">
                  Once you delete your account, all your data will be permanently removed. 
                  This action cannot be undone.
                </p>
                <Button variant="destructive" size="sm">
                  Delete My Account
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Notification Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">Email Notifications</p>
                  <p className="text-sm text-muted-foreground">Receive updates via email</p>
                </div>
                <input type="checkbox" defaultChecked className="h-5 w-5" />
              </div>
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">Price Alerts</p>
                  <p className="text-sm text-muted-foreground">Get notified about price changes</p>
                </div>
                <input type="checkbox" defaultChecked className="h-5 w-5" />
              </div>
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">Weekly Summary</p>
                  <p className="text-sm text-muted-foreground">Receive weekly activity summary</p>
                </div>
                <input type="checkbox" className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
