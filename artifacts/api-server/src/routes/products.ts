import { Router } from "express";

const router = Router();

// In-memory cache: query -> { results, timestamp }
const cache = new Map<string, { results: unknown[]; timestamp: number }>();
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

interface ProductResult {
  name: string;
  price: number | null;
  priceDisplay: string;
  platform: string;
  availability: "In Stock" | "Out of Stock" | "Unknown";
  productUrl: string;
  image: string | null;
  isBestDeal: boolean;
}

function generateMockResults(query: string): ProductResult[] {
  const q = encodeURIComponent(query);
  const lq = query.toLowerCase();

  const platforms = [
    {
      platform: "Amazon",
      baseUrl: `https://www.amazon.in/s?k=${q}`,
      image: null,
      priceVariance: 1.0,
    },
    {
      platform: "Flipkart",
      baseUrl: `https://www.flipkart.com/search?q=${q}`,
      image: null,
      priceVariance: 0.97,
    },
    {
      platform: "Reliance Digital",
      baseUrl: `https://www.reliancedigital.in/search?q=${q}`,
      image: null,
      priceVariance: 1.02,
    },
    {
      platform: "Croma",
      baseUrl: `https://www.croma.com/searchB?q=${q}`,
      image: null,
      priceVariance: 1.03,
    },
  ];

  // Estimate a base price based on keywords in the query
  let basePrice = 15000;
  if (lq.includes("iphone") || lq.includes("apple")) {
    basePrice = lq.includes("15 pro") ? 134900 : lq.includes("15") ? 79900 : lq.includes("14") ? 69900 : 59900;
  } else if (lq.includes("samsung") && (lq.includes("s24") || lq.includes("galaxy s"))) {
    basePrice = 79999;
  } else if (lq.includes("laptop") || lq.includes("macbook")) {
    basePrice = lq.includes("mac") ? 99900 : lq.includes("dell") ? 55000 : lq.includes("hp") ? 50000 : 45000;
  } else if (lq.includes("tv") || lq.includes("television")) {
    basePrice = lq.includes("55") ? 45000 : lq.includes("65") ? 65000 : 35000;
  } else if (lq.includes("tablet") || lq.includes("ipad")) {
    basePrice = lq.includes("ipad") ? 59900 : 25000;
  } else if (lq.includes("headphone") || lq.includes("earphone") || lq.includes("airpod")) {
    basePrice = lq.includes("airpod") ? 19900 : lq.includes("sony") ? 29900 : 5000;
  } else if (lq.includes("phone") || lq.includes("realme") || lq.includes("oneplus") || lq.includes("xiaomi") || lq.includes("redmi")) {
    basePrice = lq.includes("realme") ? 12999 : lq.includes("oneplus") ? 27999 : 15000;
  }

  const results: ProductResult[] = platforms.map((p) => {
    const price = Math.round(basePrice * p.priceVariance);
    const availability = Math.random() > 0.2 ? "In Stock" : "Out of Stock";
    return {
      name: `${query} - ${p.platform} Listing`,
      price,
      priceDisplay: `₹${price.toLocaleString("en-IN")}`,
      platform: p.platform,
      availability,
      productUrl: p.baseUrl,
      image: null,
      isBestDeal: false,
    };
  });

  // Mark the cheapest in-stock item as best deal
  const inStock = results.filter(r => r.availability === "In Stock" && r.price !== null);
  if (inStock.length > 0) {
    const minPrice = Math.min(...inStock.map(r => r.price!));
    const bestDeal = results.find(r => r.price === minPrice && r.availability === "In Stock");
    if (bestDeal) bestDeal.isBestDeal = true;
  }

  return results;
}

router.get("/search", async (req, res) => {
  const query = (req.query["query"] as string || "").trim();
  if (!query) {
    res.status(400).json({ error: "Bad Request", message: "query parameter is required" });
    return;
  }

  const cacheKey = query.toLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    res.json({ query, results: cached.results, cached: true });
    return;
  }

  const results = generateMockResults(query);

  cache.set(cacheKey, { results, timestamp: Date.now() });
  res.json({ query, results, cached: false });
});

export default router;
