import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Cloud, Droplets, Sun, Wind } from "lucide-react";
import { MOCK_WEATHER } from "@/lib/mockData";

export function WeatherWidget() {
  return (
    <Card className="overflow-hidden bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-lg">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <CardTitle className="text-blue-50 flex items-center gap-2">
            <Sun className="h-5 w-5" />
            Weather Insights
          </CardTitle>
          <span className="text-xs font-medium bg-white/20 px-2 py-1 rounded-full">Live</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between mt-2">
          <div>
            <div className="text-5xl font-bold tracking-tighter">{MOCK_WEATHER.temp}°</div>
            <p className="text-blue-100 font-medium mt-1">{MOCK_WEATHER.condition}</p>
          </div>
          <Sun className="h-16 w-16 text-yellow-300 animate-pulse" />
        </div>
        
        <div className="grid grid-cols-2 gap-4 mt-6">
          <div className="bg-white/10 p-3 rounded-xl backdrop-blur-sm flex items-center gap-3">
            <Droplets className="h-5 w-5 text-blue-200" />
            <div>
              <p className="text-xs text-blue-200">Humidity</p>
              <p className="font-semibold">{MOCK_WEATHER.humidity}%</p>
            </div>
          </div>
          <div className="bg-white/10 p-3 rounded-xl backdrop-blur-sm flex items-center gap-3">
            <Wind className="h-5 w-5 text-blue-200" />
            <div>
              <p className="text-xs text-blue-200">Wind</p>
              <p className="font-semibold">{MOCK_WEATHER.windSpeed} km/h</p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10">
          <div className="flex justify-between text-center">
            {MOCK_WEATHER.forecast.map((day, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <span className="text-xs text-blue-200">{day.day}</span>
                <day.icon className="h-4 w-4 my-1" />
                <span className="text-sm font-bold">{day.temp}°</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
