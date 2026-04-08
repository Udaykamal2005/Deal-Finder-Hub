import { useParams, Link } from "wouter";
import { 
  useGetCoupon, 
  getGetCouponQueryKey,
  useSaveCoupon,
  useUseCoupon,
  useDeleteCoupon
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Copy, Heart, Clock, ArrowLeft, Trash2, ShieldCheck, CheckCircle2 } from "lucide-react";

export default function CouponDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: coupon, isLoading, isError } = useGetCoupon(id, {
    query: {
      enabled: !!id,
      queryKey: getGetCouponQueryKey(id)
    }
  });

  const saveMutation = useSaveCoupon({
    mutation: {
      onSuccess: (res) => {
        toast({ title: res.message });
        queryClient.invalidateQueries({ queryKey: getGetCouponQueryKey(id) });
      }
    }
  });

  const useMutation = useUseCoupon({
    mutation: {
      onSuccess: (res) => {
        toast({ 
          title: "Coupon used successfully!",
          description: "Hope you enjoyed the savings."
        });
        queryClient.invalidateQueries({ queryKey: getGetCouponQueryKey(id) });
      }
    }
  });

  const deleteMutation = useDeleteCoupon();

  const handleCopy = () => {
    if (!coupon) return;
    navigator.clipboard.writeText(coupon.code);
    toast({
      title: "Code copied!",
      description: "Coupon code copied to clipboard",
    });
    useMutation.mutate({ id });
  };

  const handleSaveToggle = () => {
    saveMutation.mutate({ id });
  };

  const isOwner = user?.id === coupon?.uploadedBy;

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl space-y-6">
        <Skeleton className="h-10 w-32" />
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-1/3 mb-2" />
            <Skeleton className="h-4 w-1/4" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-16 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError || !coupon) {
    return (
      <div className="container mx-auto px-4 py-20 text-center max-w-md">
        <h2 className="text-2xl font-bold mb-2">Coupon Not Found</h2>
        <p className="text-muted-foreground mb-6">The coupon you're looking for doesn't exist or has been removed.</p>
        <Button asChild>
          <Link href="/discover">Back to Discover</Link>
        </Button>
      </div>
    );
  }

  const isExpiringSoon = () => {
    if (!coupon.expiryDate || coupon.noExpiry || coupon.isExpired) return false;
    const expiry = new Date(coupon.expiryDate).getTime();
    const now = new Date().getTime();
    const daysLeft = (expiry - now) / (1000 * 60 * 60 * 24);
    return daysLeft > 0 && daysLeft <= 3;
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl space-y-6">
      <Button variant="ghost" className="text-muted-foreground mb-2" asChild>
        <Link href="/discover">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to deals
        </Link>
      </Button>

      <Card className={`overflow-hidden border-2 ${coupon.isExpired ? 'opacity-80' : 'border-primary/20 shadow-md'}`}>
        <CardHeader className="pb-4 border-b bg-muted/30">
          <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="bg-white">{coupon.source}</Badge>
                {coupon.isExpired && <Badge variant="destructive">Expired</Badge>}
                {isExpiringSoon() && <Badge variant="secondary" className="bg-amber-100 text-amber-800 border-amber-200">Expiring Soon</Badge>}
              </div>
              <CardTitle className="text-3xl font-extrabold text-gray-900 tracking-tight">{coupon.brand}</CardTitle>
            </div>
            
            <div className="flex items-center gap-3">
              <Button 
                variant="outline" 
                size="sm"
                className={`gap-2 ${coupon.isSaved ? 'text-red-600 border-red-200 bg-red-50' : ''}`}
                onClick={handleSaveToggle}
                disabled={saveMutation.isPending}
              >
                <Heart className="h-4 w-4" fill={coupon.isSaved ? "currentColor" : "none"} />
                {coupon.isSaved ? "Saved" : "Save Deal"}
              </Button>
              
              {isOwner && (
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={() => {
                    if (window.confirm("Are you sure you want to delete this coupon?")) {
                      deleteMutation.mutate({ id }, {
                        onSuccess: () => {
                          toast({ title: "Coupon deleted" });
                          window.history.back();
                        }
                      });
                    }
                  }}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pt-6 space-y-8">
          <div className="space-y-2">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Offer Details
            </h3>
            <p className="text-gray-700 leading-relaxed text-base whitespace-pre-line">
              {coupon.description || "No description provided for this offer."}
            </p>
          </div>

          <div className="bg-primary/5 rounded-2xl p-6 border border-primary/20 text-center space-y-4">
            <p className="text-sm font-medium text-primary uppercase tracking-widest">Coupon Code</p>
            <div className="bg-white px-6 py-4 rounded-xl shadow-sm inline-block min-w-[200px] border border-gray-200 border-dashed mx-auto select-all">
              <span className="font-mono text-3xl font-black text-gray-900 tracking-widest">{coupon.code}</span>
            </div>
            <div className="pt-2">
              <Button size="lg" className="w-full sm:w-auto font-bold text-lg h-14 px-8" onClick={handleCopy}>
                <Copy className="mr-2 h-5 w-5" />
                Copy Code
              </Button>
              <p className="text-xs text-muted-foreground mt-3">
                Used successfully {coupon.usageCount} times by the community
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
            <div className="flex items-center gap-3">
              <div className="bg-muted p-2 rounded-full">
                <Clock className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">Valid Until</p>
                <p className="text-sm text-muted-foreground">
                  {coupon.noExpiry ? "No expiry date" : coupon.expiryDate ? new Date(coupon.expiryDate).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : "Unknown"}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="bg-muted p-2 rounded-full">
                <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">Uploaded By</p>
                <p className="text-sm text-muted-foreground">{coupon.uploaderName}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
