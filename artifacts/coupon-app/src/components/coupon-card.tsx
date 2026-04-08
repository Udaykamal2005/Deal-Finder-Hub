import { Coupon } from "@workspace/api-client-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Copy, Heart, Clock, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

interface CouponCardProps {
  coupon: Coupon;
  onSaveToggle?: (id: number) => void;
  isSaving?: boolean;
}

export function CouponCard({ coupon, onSaveToggle, isSaving }: CouponCardProps) {
  const { toast } = useToast();

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(coupon.code);
    toast({
      title: "Code copied!",
      description: "Coupon code copied to clipboard",
    });
  };

  const isExpiringSoon = () => {
    if (!coupon.expiryDate || coupon.noExpiry || coupon.isExpired) return false;
    const expiry = new Date(coupon.expiryDate).getTime();
    const now = new Date().getTime();
    const daysLeft = (expiry - now) / (1000 * 60 * 60 * 24);
    return daysLeft > 0 && daysLeft <= 3;
  };

  return (
    <Card className={`overflow-hidden flex flex-col transition-all hover:shadow-md ${coupon.isExpired ? 'opacity-70 grayscale-[0.5]' : ''}`}>
      <CardHeader className="pb-3 border-b bg-muted/30">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <CardTitle className="text-xl font-bold">{coupon.brand}</CardTitle>
            <div className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
              <span>via {coupon.source}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2 items-end">
            {coupon.isExpired && <Badge variant="destructive">Expired</Badge>}
            {isExpiringSoon() && <Badge variant="secondary" className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200">Expiring Soon</Badge>}
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4 flex-1">
        <p className="text-sm text-gray-700 line-clamp-2 min-h-[40px] mb-4">
          {coupon.description || "No description provided."}
        </p>
        
        <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 flex items-center justify-between group relative overflow-hidden">
          <code className="font-mono font-bold text-lg text-primary tracking-wider">{coupon.code}</code>
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-primary" onClick={handleCopy}>
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
      <CardFooter className="flex items-center justify-between border-t bg-muted/10 py-3">
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {coupon.noExpiry ? "No expiry" : coupon.expiryDate ? new Date(coupon.expiryDate).toLocaleDateString() : "Unknown"}
          </div>
          <div>Used {coupon.usageCount} times</div>
        </div>
        <div className="flex items-center gap-2">
          {onSaveToggle && (
            <Button 
              size="icon" 
              variant="ghost" 
              className={`h-8 w-8 rounded-full ${coupon.isSaved ? 'text-red-500 hover:text-red-600 hover:bg-red-50' : 'text-gray-400 hover:text-gray-600'}`}
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onSaveToggle(coupon.id); }}
              disabled={isSaving}
            >
              <Heart className="h-4 w-4" fill={coupon.isSaved ? "currentColor" : "none"} />
            </Button>
          )}
          <Button size="sm" variant="outline" className="text-xs h-8" asChild>
            <Link href={`/coupon/${coupon.id}`}>
              View Details <ExternalLink className="ml-1 h-3 w-3" />
            </Link>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
