import { useEffect, useState } from "react";
import { Link } from "wouter";
import { 
  useGetDashboardStats, 
  getGetDashboardStatsQueryKey,
  useGetMyUploadedCoupons,
  getGetMyUploadedCouponsQueryKey,
  useGetMySavedCoupons,
  getGetMySavedCouponsQueryKey,
  useSaveCoupon
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CouponCard } from "@/components/coupon-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Upload, Heart, Activity, AlertCircle, Sparkles, Medal } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({
    query: { queryKey: getGetDashboardStatsQueryKey() }
  });
  
  const { data: uploadedCoupons, isLoading: uploadedLoading } = useGetMyUploadedCoupons({
    query: { queryKey: getGetMyUploadedCouponsQueryKey() }
  });
  
  const { data: savedCoupons, isLoading: savedLoading } = useGetMySavedCoupons({
    query: { queryKey: getGetMySavedCouponsQueryKey() }
  });

  const saveMutation = useSaveCoupon({
    mutation: {
      onSuccess: (res, variables) => {
        toast({ title: res.message });
        queryClient.invalidateQueries({ queryKey: getGetMySavedCouponsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMyUploadedCouponsQueryKey() });
      }
    }
  });

  const handleSaveToggle = (id: number) => {
    saveMutation.mutate({ id });
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 mb-2">Welcome back!</h1>
        <p className="text-muted-foreground text-lg">Here's what's happening with your deals.</p>
      </div>

      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-primary text-primary-foreground border-none">
            <CardHeader className="pb-2">
              <CardDescription className="text-primary-foreground/80 font-medium uppercase tracking-wider text-xs">Total Points</CardDescription>
              <CardTitle className="text-4xl flex items-center gap-2">
                <Sparkles className="h-6 w-6" />
                {stats.points}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm font-medium text-primary-foreground/90">Rank #{stats.rank || "-"} in community</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="font-medium uppercase tracking-wider text-xs text-muted-foreground flex items-center gap-1.5">
                <Upload className="h-4 w-4" /> Uploaded
              </CardDescription>
              <CardTitle className="text-3xl">{stats.totalUploaded}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground">{stats.activeCoupons} active, {stats.expiredCoupons} expired</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="font-medium uppercase tracking-wider text-xs text-muted-foreground flex items-center gap-1.5">
                <Heart className="h-4 w-4 text-red-500" /> Saved
              </CardDescription>
              <CardTitle className="text-3xl">{stats.totalSaved}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground">Ready to be used</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="font-medium uppercase tracking-wider text-xs text-muted-foreground flex items-center gap-1.5">
                <Medal className="h-4 w-4 text-amber-500" /> Badges
              </CardDescription>
              <CardTitle className="text-2xl flex flex-wrap gap-1 mt-1">
                {stats.badges && stats.badges.length > 0 ? (
                  stats.badges.map(b => (
                    <span key={b} className="text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded-full font-bold border border-amber-200">
                      {b}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground font-normal">None yet</span>
                )}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Tabs defaultValue="saved" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="saved" className="text-base py-2.5 font-semibold">Saved Coupons</TabsTrigger>
              <TabsTrigger value="uploaded" className="text-base py-2.5 font-semibold">My Uploads</TabsTrigger>
            </TabsList>
            
            <TabsContent value="saved" className="space-y-4">
              {savedLoading ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  <Skeleton className="h-64" /><Skeleton className="h-64" />
                </div>
              ) : savedCoupons && savedCoupons.length > 0 ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  {savedCoupons.map(coupon => (
                    <CouponCard 
                      key={coupon.id} 
                      coupon={coupon} 
                      onSaveToggle={handleSaveToggle}
                      isSaving={saveMutation.isPending}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16 px-4 bg-white rounded-xl border border-dashed flex flex-col items-center">
                  <Heart className="h-12 w-12 text-gray-300 mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 mb-2">No saved coupons</h3>
                  <p className="text-gray-500 mb-6 max-w-md">You haven't saved any coupons yet. Browse the community uploads to find great deals.</p>
                  <Link href="/discover" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">
                    Discover Deals
                  </Link>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="uploaded" className="space-y-4">
              {uploadedLoading ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  <Skeleton className="h-64" /><Skeleton className="h-64" />
                </div>
              ) : uploadedCoupons && uploadedCoupons.length > 0 ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  {uploadedCoupons.map(coupon => (
                    <CouponCard 
                      key={coupon.id} 
                      coupon={coupon} 
                      onSaveToggle={handleSaveToggle}
                      isSaving={saveMutation.isPending}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16 px-4 bg-white rounded-xl border border-dashed flex flex-col items-center">
                  <Upload className="h-12 w-12 text-gray-300 mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Share your first deal</h3>
                  <p className="text-gray-500 mb-6 max-w-md">Help the community save money by sharing a coupon you're not going to use.</p>
                  <Link href="/add-coupon" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">
                    Upload Coupon
                  </Link>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <div>
          <Card className="sticky top-24">
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {statsLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" />
                </div>
              ) : stats && stats.recentActivity && stats.recentActivity.length > 0 ? (
                <div className="space-y-6">
                  {stats.recentActivity.map((activity, i) => (
                    <div key={i} className="flex gap-3 items-start">
                      <div className={`mt-0.5 rounded-full p-1.5 ${
                        activity.type === 'uploaded' ? 'bg-blue-100 text-blue-600' :
                        activity.type === 'saved' ? 'bg-red-100 text-red-600' :
                        'bg-green-100 text-green-600'
                      }`}>
                        {activity.type === 'uploaded' ? <Upload className="h-3.5 w-3.5" /> :
                         activity.type === 'saved' ? <Heart className="h-3.5 w-3.5" /> :
                         <Sparkles className="h-3.5 w-3.5" />}
                      </div>
                      <div>
                        <p className="text-sm">
                          You <span className="font-semibold">{activity.type}</span> a <span className="font-medium text-gray-900">{activity.couponBrand}</span> coupon
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {new Date(activity.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground">No recent activity.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
