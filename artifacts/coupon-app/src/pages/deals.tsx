import { useState, useEffect } from "react";
import { 
  useSearchProducts, 
  getSearchProductsQueryKey 
} from "@workspace/api-client-react";
import { ProductCard } from "@/components/product-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, ShoppingBag, Zap } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

// Simple debounce hook implementation inline
function useLocalDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

export default function Deals() {
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const debouncedInput = useLocalDebounce(searchInput, 500);

  // Update query when debounced input changes (auto-search)
  useEffect(() => {
    if (debouncedInput.length >= 3 || debouncedInput.length === 0) {
      setQuery(debouncedInput);
    }
  }, [debouncedInput]);

  const { data, isLoading, isError } = useSearchProducts({ query }, {
    query: {
      enabled: query.length >= 3,
      queryKey: getSearchProductsQueryKey({ query }),
      keepPreviousData: true
    }
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setQuery(searchInput.trim());
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900">Compare Prices</h1>
        <p className="text-lg text-muted-foreground">
          Search for electronics, phones, and appliances to instantly compare prices across Amazon, Flipkart, Croma, and Reliance Digital.
        </p>

        <form onSubmit={handleSearchSubmit} className="relative mt-8 max-w-xl mx-auto">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            placeholder="Search for 'iPhone 15', 'Sony Headphones'..."
            className="pl-12 h-14 text-lg rounded-full shadow-sm"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Button 
            type="submit" 
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full"
            disabled={isLoading || searchInput.length < 3}
          >
            Search
          </Button>
        </form>
      </div>

      <div className="pt-8">
        {query.length > 0 && query.length < 3 ? (
          <div className="text-center py-12 text-muted-foreground">
            Please enter at least 3 characters to search.
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-64 rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="text-center py-12 text-red-500">
            Failed to search products. Please try again.
          </div>
        ) : data?.results && data.results.length > 0 ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                Results for "{data.query}"
              </h2>
              <div className="text-sm text-muted-foreground bg-white px-3 py-1 rounded-full shadow-sm border">
                Found {data.results.length} deals
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {data.results.map((product, idx) => (
                <ProductCard key={`${product.platform}-${idx}`} product={product} />
              ))}
            </div>
          </div>
        ) : query.length >= 3 ? (
          <div className="text-center py-20 bg-white rounded-xl border border-dashed">
            <ShoppingBag className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">No products found</h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              We couldn't find any products matching "{query}". Try different keywords.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12">
            <div className="bg-white p-6 rounded-2xl border text-center space-y-3">
              <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center mx-auto text-primary">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg">Live Search</h3>
              <p className="text-muted-foreground text-sm">We search across multiple platforms simultaneously to bring you live prices.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border text-center space-y-3">
              <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto text-green-600">
                <Zap className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg">Best Deals Highlighted</h3>
              <p className="text-muted-foreground text-sm">We automatically identify the lowest price in stock so you don't have to guess.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border text-center space-y-3">
              <div className="bg-amber-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto text-amber-600">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg">Direct Links</h3>
              <p className="text-muted-foreground text-sm">One click takes you directly to the product page on the retailer's app or website.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
