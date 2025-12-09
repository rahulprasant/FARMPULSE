import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BrainCircuit, CheckCircle2 } from "lucide-react";
import { CROP_RECOMMENDATIONS } from "@/lib/mockData";

export function CropRecommendation() {
  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-primary">
          <BrainCircuit className="h-5 w-5" />
          AI Smart Recommendations
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {CROP_RECOMMENDATIONS.map((rec, i) => (
          <div key={i} className="bg-white p-4 rounded-xl shadow-sm border border-primary/10">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-lg">{rec.crop}</h3>
              <Badge variant={rec.profitPotential === "High" ? "default" : "secondary"}>
                {rec.profitPotential} Profit
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-sm text-green-700 font-medium mb-2">
              <CheckCircle2 className="h-4 w-4" />
              {rec.confidence}% Match Score
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {rec.reason}
            </p>
          </div>
        ))}
        
        <div className="pt-2">
          <button className="w-full py-2 text-sm font-medium text-primary hover:bg-primary/10 rounded-lg transition-colors">
            View Full Analysis →
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
