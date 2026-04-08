import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { 
  useListCoupons, 
  getListCouponsQueryKey,
  useSaveCoupon,
  ListCouponsFilter 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CouponCard } from "@/components/coupon-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, RefreshCw, AlertCircle } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const SOURCES = [
  "All",
  "PhonePe",
  "GPay",
  "Amazon Pay",
  "Paytm",
  "CRED",
  "Swiggy",
  "Zomato",
  "Other"
];

// Simple debounce hook implementation inline for this file
function useLocalDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

export default function Discover() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [search, setSearch] = useState("");
  const debouncedSearch = useLocalDebounce(search, 400);
  
  const [filter, setFilter] = useState<ListCouponsFilter>("all");
  const [source, setSource] = useState<string>("All");
  
  const queryParams = {
    search: debouncedSearch || undefined,
    filter: filter,
    source: source !== "All" ? source : undefined,
  };

  const { data, isLoading, isError, refetch } = useListCoupons(queryParams, {
    query: {
      queryKey: getListCouponsQueryKey(queryParams),
      keepPreviousData: true
    }
  });

  const saveMutation = useSaveCoupon({
    mutation: {
      onSuccess: (res) => {
        toast({ title: res.message });
        queryClient.invalidateQueries({ queryKey: getListCouponsQueryKey(queryParams) });
      }
    }
  });

  const handleSaveToggle = (id: number) => {
    saveMutation.mutate({ id });
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Discover Deals</h1>
          <p className="text-muted-foreground mt-1">Find community-shared coupons from top apps</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border flex flex-col md:flex-row gap-4 items-center">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search brands, codes..."
            className="pl-9 h-11"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        
        <div className="flex-1 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 hide-scrollbar">
          <Tabs value={filter} onValueChange={(v) => setFilter(v as ListCouponsFilter)} className="w-full">
            <TabsList className="h-11 inline-flex w-full md:w-auto justify-start">
              <TabsTrigger value="all" className="px-4">All Deals</TabsTrigger>
              <TabsTrigger value="new" className="px-4">Fresh</TabsTrigger>
              <TabsTrigger value="popular" className="px-4">Popular</TabsTrigger>
              <TabsTrigger value="expiring_soon" className="px-4 text-amber-700 data-[state=active]:text-amber-800">Expiring Soon</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="w-full md:w-48 flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
          <Select value={source} onValueChange={setSource}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Source App" />
            </SelectTrigger>
            <SelectContent>
              {SOURCES.map(s => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isError ? (
        <div className="p-8 text-center bg-red-50 text-red-800 rounded-xl border border-red-200">
          <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="font-semibold">Failed to load coupons</p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-4 border-red-200 hover:bg-red-100">
            <RefreshCw className="h-4 w-4 mr-2" /> Try Again
          </Button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4,5,6].map(i => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : data?.coupons && data.coupons.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.coupons.map(coupon => (
            <CouponCard 
              key={coupon.id} 
              coupon={coupon} 
              onSaveToggle={handleSaveToggle}
              isSaving={saveMutation.isPending}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-xl border border-dashed">
          <Ticket className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">No coupons found</h3>
          <p className="text-gray-500 mb-6 max-w-md mx-auto">
            Try adjusting your search filters or be the first to upload a coupon for this brand.
          </p>
          <Button onClick={() => { setSearch(""); setFilter("all"); setSource("All"); }} variant="outline">
            Clear Filters
          </Button>
        </div>
      )}
    </div>
  );
}
