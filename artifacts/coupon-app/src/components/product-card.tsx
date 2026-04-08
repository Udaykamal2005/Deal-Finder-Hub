import { ProductResult } from "@workspace/api-client-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, ShoppingCart, AlertCircle } from "lucide-react";

interface ProductCardProps {
  product: ProductResult;
}

export function ProductCard({ product }: ProductCardProps) {
  const isInStock = product.availability === "In Stock";
  const isOutOfStock = product.availability === "Out of Stock";

  return (
    <Card className="flex flex-col h-full overflow-hidden hover:shadow-md transition-shadow">
      {product.image && (
        <div className="relative aspect-square bg-white border-b p-4 flex items-center justify-center">
          <img 
            src={product.image} 
            alt={product.name} 
            className="max-h-full max-w-full object-contain mix-blend-multiply"
            loading="lazy"
          />
          {product.isBestDeal && (
            <div className="absolute top-2 right-2">
              <Badge className="bg-green-600 hover:bg-green-700 text-white font-bold px-2 py-1 shadow-sm">
                Best Deal
              </Badge>
            </div>
          )}
        </div>
      )}
      
      <CardHeader className="p-4 pb-2 flex-none">
        {!product.image && product.isBestDeal && (
          <div className="mb-2">
            <Badge className="bg-green-600 hover:bg-green-700 text-white font-bold">
              Best Deal
            </Badge>
          </div>
        )}
        <h3 className="font-semibold text-sm line-clamp-2 leading-tight" title={product.name}>
          {product.name}
        </h3>
      </CardHeader>
      
      <CardContent className="p-4 pt-0 flex-1 flex flex-col justify-end">
        <div className="flex items-center gap-2 mb-3">
          <Badge variant="outline" className="text-xs font-normal">
            {product.platform}
          </Badge>
        </div>
        <div className="text-xl font-bold text-gray-900 tracking-tight">
          {product.priceDisplay}
        </div>
      </CardContent>
      
      <CardFooter className="p-4 pt-0 border-t mt-auto bg-muted/10 flex flex-col gap-3">
        <div className="flex w-full items-center justify-between text-xs font-medium">
          <span className="text-muted-foreground">Availability</span>
          {isInStock ? (
             <span className="text-green-600 flex items-center"><ShoppingCart className="h-3 w-3 mr-1"/> In Stock</span>
          ) : isOutOfStock ? (
             <span className="text-red-500 flex items-center"><AlertCircle className="h-3 w-3 mr-1"/> Out of Stock</span>
          ) : (
             <span className="text-gray-500">Unknown</span>
          )}
        </div>
        
        <Button 
          className="w-full text-sm font-semibold" 
          variant={product.isBestDeal ? "default" : "outline"}
          asChild
          disabled={isOutOfStock}
        >
          <a href={product.productUrl} target="_blank" rel="noopener noreferrer">
            View on {product.platform}
            <ExternalLink className="ml-2 h-3.5 w-3.5" />
          </a>
        </Button>
      </CardFooter>
    </Card>
  );
}
