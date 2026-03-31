import { Sidebar } from "./Sidebar";
import { Bell, Search, Camera, Pencil } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/lib/AuthContext";
import { useState, useRef } from "react";
import Chatbot from "@/components/dashboard/Chatbot";
import SupportWidget from "@/components/dashboard/SupportWidget";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface DashboardLayoutProps {
  children: React.ReactNode;
  role: "farmer" | "distributor" | "consumer";
  showSupportWidget?: boolean;
}

// Role-based emoji icons
const roleEmojis = {
  farmer: "👨‍🌾",
  distributor: "🚚",
  consumer: "🛒"
};

export function DashboardLayout({ children, role, showSupportWidget = true }: DashboardLayoutProps) {
  const { user, updateProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Get user initials for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Handle profile photo upload
  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      // Convert to base64 for simple storage (in production, use proper file upload)
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        await updateProfile({ avatarUrl: base64String });
        setIsUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Error uploading photo:', error);
      setIsUploading(false);
    }
  };

  // Handle emoji selection
  const handleEmojiSelect = async (emoji: string) => {
    await updateProfile({ avatarUrl: `emoji:${emoji}` });
  };

  // Common emojis for profile
  const profileEmojis = ["😀", "😎", "🤓", "🧑‍💼", "👨‍🌾", "👩‍🌾", "🚚", "🛒", "🌱", "🌾", "🍎", "🥕"];

  return (
    <div className="min-h-screen bg-background">
      <Sidebar role={role} />
      
      <div className="pl-64">
        {/* Top Header */}
        <header className="h-16 border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10 px-8 flex items-center justify-between">
          <div className="w-96">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search markets, crops, or orders..." 
                className="pl-10 bg-background/50 border-transparent focus:bg-background focus:border-input transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-primary">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2 right-2 h-2 w-2 bg-red-500 rounded-full border-2 border-white"></span>
            </Button>
            
            <div className="flex items-center gap-3 pl-4 border-l">
              <div className="text-right hidden md:block">
                <p className="text-sm font-medium leading-none">{user?.name || 'Guest User'}</p>
                <p className="text-xs text-muted-foreground capitalize">{role}</p>
              </div>
              
              {/* Avatar with Edit Option */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <div className="relative group cursor-pointer">
                    <Avatar className="h-9 w-9 border-2 border-primary/20 shadow-sm transition-transform group-hover:scale-105">
                      {user?.avatarUrl?.startsWith('emoji:') ? (
                        <AvatarFallback className="bg-primary/10 text-lg">
                          {user.avatarUrl.replace('emoji:', '')}
                        </AvatarFallback>
                      ) : user?.avatarUrl ? (
                        <AvatarImage src={user.avatarUrl} alt={user.name} />
                      ) : (
                        <AvatarFallback className="bg-primary/10 text-primary font-medium text-lg">
                          {roleEmojis[role]}
                        </AvatarFallback>
                      )}
                      {!user?.avatarUrl?.startsWith('emoji:') && !user?.avatarUrl && (
                        <AvatarFallback className="bg-primary/10 text-primary font-medium">
                          {user ? getInitials(user.name) : roleEmojis[role]}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    {/* Edit overlay on hover */}
                    <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Pencil className="h-3 w-3 text-white" />
                    </div>
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onClick={() => fileInputRef.current?.click()} className="cursor-pointer">
                    <Camera className="h-4 w-4 mr-2" />
                    {isUploading ? 'Uploading...' : 'Upload Photo'}
                  </DropdownMenuItem>
                  <div className="px-2 py-2">
                    <p className="text-xs text-muted-foreground mb-2">Or choose an emoji:</p>
                    <div className="grid grid-cols-6 gap-1">
                      {profileEmojis.map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => handleEmojiSelect(emoji)}
                          className="text-lg p-1 hover:bg-accent rounded transition-colors"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
              
              {/* Hidden file input for photo upload */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="p-8 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
          {children}
        </main>
      </div>

      {/* Chatbot & Support Widgets (bottom-right) */}
      <Chatbot isOpen={false} />
      {showSupportWidget && <SupportWidget />}
    </div>
  );
}
