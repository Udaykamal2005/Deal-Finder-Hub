import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useLocation } from "wouter";
import { useCreateCoupon, CreateCouponBodySource } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Upload, AlertCircle } from "lucide-react";

const couponSchema = z.object({
  brand: z.string().min(1, "Brand is required"),
  code: z.string().min(1, "Coupon code is required"),
  description: z.string().optional(),
  expiryDate: z.string().optional().nullable(),
  noExpiry: z.boolean().default(false),
  source: z.enum([
    "PhonePe", "GPay", "Amazon Pay", "Paytm", "CRED", "Swiggy", "Zomato", "Other"
  ]),
});

export default function AddCoupon() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createMutation = useCreateCoupon();

  const form = useForm<z.infer<typeof couponSchema>>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      brand: "",
      code: "",
      description: "",
      expiryDate: null,
      noExpiry: false,
      source: "Other",
    },
  });

  const noExpiry = form.watch("noExpiry");

  const onSubmit = (data: z.infer<typeof couponSchema>) => {
    // If noExpiry is true, set expiryDate to null
    const payload = {
      ...data,
      description: data.description || "",
      expiryDate: data.noExpiry ? null : (data.expiryDate || null),
      source: data.source as CreateCouponBodySource
    };

    createMutation.mutate(
      { data: payload },
      {
        onSuccess: (res) => {
          toast({ title: "Coupon shared successfully!", description: "Thanks for helping the community save!" });
          setLocation(`/coupon/${res.id}`);
        },
        onError: (err: any) => {
          toast({
            title: "Failed to share coupon",
            description: err.data?.message || err.message || "An error occurred",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Share a Deal</h1>
        <p className="text-muted-foreground mt-1">Upload a coupon you won't use and earn points!</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-primary" />
            Coupon Details
          </CardTitle>
          <CardDescription>
            Fill in the details exactly as they appear on your coupon.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="brand"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Brand</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Myntra, Flipkart, Ajio" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="source"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Source App</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Where did you get this?" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {["PhonePe", "GPay", "Amazon Pay", "Paytm", "CRED", "Swiggy", "Zomato", "Other"].map(s => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Coupon Code</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. SAVE50, FREEDEL" className="font-mono uppercase tracking-wider text-lg" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description / T&C (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="What's the offer? E.g. 50% off up to ₹100 on minimum order of ₹299." 
                        className="resize-none" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-4 p-4 bg-muted/30 rounded-xl border">
                <FormField
                  control={form.control}
                  name="noExpiry"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          This coupon does not expire
                        </FormLabel>
                      </div>
                    </FormItem>
                  )}
                />

                {!noExpiry && (
                  <FormField
                    control={form.control}
                    name="expiryDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Expiry Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} value={field.value || ''} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3 text-amber-800 text-sm">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
                <p>
                  <strong>Note:</strong> Fake or invalid coupons will be flagged by the community and may result in account suspension.
                </p>
              </div>

              <Button
                type="submit"
                className="w-full text-lg h-12"
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? "Sharing Deal..." : "Share Deal"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
