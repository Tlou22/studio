
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { planRoute, type PlanRouteOutput } from '@/ai/flows/plan-route-flow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Route, ArrowRight, AlertTriangle, Wand2, Footprints } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSettings } from '@/context/SettingsContext';

const formSchema = z.object({
  start: z.string().min(3, 'Please enter a starting point.'),
  end: z.string().min(3, 'Please enter a destination.'),
});

const MultiHopRoutePlanner = () => {
  const [plan, setPlan] = useState<PlanRouteOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { currencySymbol } = useSettings();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { start: '', end: '' },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    setPlan(null);
    setError(null);
    try {
      const result = await planRoute(values);
      setPlan(result);
    } catch (e) {
      console.error('Error planning route:', e);
      const errorMessage = e instanceof Error ? e.message : 'An unexpected error occurred.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const renderPlan = () => {
    if (!plan) return null;

    if (!plan.isPossible) {
      return (
        <Alert variant="destructive" className="mt-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Route Not Found</AlertTitle>
          <AlertDescription>{plan.reason || 'The AI could not find a route with the available community data.'}</AlertDescription>
        </Alert>
      );
    }

    const totalFare = plan.plan.reduce((acc, step) => {
        if(step.fare) {
            const fareNumber = parseFloat(step.fare.replace(/[^0-9.-]+/g,""));
            if(!isNaN(fareNumber)) {
                return acc + fareNumber;
            }
        }
        return acc;
    }, 0);

    return (
      <Card className="mt-6 bg-primary/5 border-primary/20">
        <CardHeader>
          <CardTitle>Your Route Plan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ol className="relative border-l border-primary/30 space-y-6 ml-2">
            {plan.plan.map((step, index) => (
              <li key={step.step} className="ml-6">
                <span className="absolute flex items-center justify-center w-8 h-8 bg-primary rounded-full -left-4 ring-4 ring-background text-primary-foreground">
                  {step.step}
                </span>
                <div className="ml-4">
                  <h3 className="font-semibold">{step.instruction}</h3>
                  <div className="text-sm text-muted-foreground mt-1 flex items-center flex-wrap gap-x-4 gap-y-1">
                      <div className="flex items-center gap-1">
                        <Footprints className="h-4 w-4" />
                        <span>From: {step.from}</span>
                      </div>
                      <div className="flex items-center gap-1">
                         <Route className="h-4 w-4" />
                        <span>To: {step.to}</span>
                      </div>
                      {step.fare && (
                        <div className="flex items-center gap-1 font-mono">
                            <span>Fare: {currencySymbol}{parseFloat(step.fare).toFixed(2)}</span>
                        </div>
                      )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
          {totalFare > 0 && (
             <div className="pt-4 border-t border-primary/20 text-right">
                <p className="font-bold text-lg">Estimated Total Fare: <span className="text-primary">{currencySymbol}{totalFare.toFixed(2)}</span></p>
             </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <FormField
              control={form.control}
              name="start"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>From</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Your current location or address" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="end"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>To</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Your final destination" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <Button type="submit" disabled={isLoading} className="w-full md:w-auto">
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Planning...
              </>
            ) : (
              <>
                <Wand2 className="mr-2 h-4 w-4" />
                Generate Plan
              </>
            )}
          </Button>
        </form>
      </Form>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>An Error Occurred</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {isLoading && (
        <div className="flex flex-col items-center justify-center text-center p-8 bg-muted rounded-lg mt-6">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4"/>
            <p className="text-lg font-semibold">The AI is planning your route...</p>
            <p className="text-muted-foreground">This may take a moment.</p>
        </div>
      )}

      {renderPlan()}
    </div>
  );
};

export default MultiHopRoutePlanner;
