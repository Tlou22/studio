
"use client";

import Link from 'next/link';
import { useSettings, type Currency } from '@/context/SettingsContext';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import Header from "@/components/Header";
import { ArrowLeft, Settings as SettingsIcon, Moon, Sun, Shield } from "lucide-react";
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import pkg from '../../../package.json';

export default function SettingsPage() {
  const { currency, setCurrency, currencySymbol, theme, toggleTheme } = useSettings();

  const handleCurrencyChange = (value: string) => {
    setCurrency(value as Currency);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <Button asChild variant="ghost" className="mb-4 -ml-4">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
          </Button>
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-primary flex items-center"><SettingsIcon className="w-6 h-6 mr-2" />Settings</CardTitle>
              <CardDescription>Manage your application settings.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                 <div className="space-y-4">
                    <h3 className="text-lg font-medium">Display</h3>
                    <div className="flex items-center justify-between rounded-lg border p-4">
                        <div className="flex items-center space-x-2">
                           {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                           <Label htmlFor="theme-toggle">
                                {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                            </Label>
                        </div>
                         <Switch
                            id="theme-toggle"
                            checked={theme === 'dark'}
                            onCheckedChange={toggleTheme}
                        />
                    </div>
                </div>

                <Separator />
                
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">General</h3>
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <Label htmlFor="currency-select">Currency</Label>
                    <Select value={currency} onValueChange={handleCurrencyChange}>
                      <SelectTrigger id="currency-select" className="w-[280px]">
                        <SelectValue placeholder="Select a currency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>African Currencies</SelectLabel>
                          <SelectItem value="DZD">Algerian Dinar (د.ج)</SelectItem>
                          <SelectItem value="AOA">Angolan Kwanza (Kz)</SelectItem>
                          <SelectItem value="BWP">Botswana Pula (P)</SelectItem>
                          <SelectItem value="BIF">Burundian Franc (FBu)</SelectItem>
                          <SelectItem value="CVE">Cape Verdean Escudo (Esc)</SelectItem>
                          <SelectItem value="KMF">Comorian Franc (CF)</SelectItem>
                          <SelectItem value="CDF">Congolese Franc (FC)</SelectItem>
                          <SelectItem value="DJF">Djiboutian Franc (Fdj)</SelectItem>
                          <SelectItem value="EGP">Egyptian Pound (E£)</SelectItem>
                          <SelectItem value="ERN">Eritrean Nakfa (Nfk)</SelectItem>
                          <SelectItem value="SZL">Eswatini Lilangeni (E)</SelectItem>
                          <SelectItem value="ETB">Ethiopian Birr (Br)</SelectItem>
                          <SelectItem value="GMD">Gambian Dalasi (D)</SelectItem>
                          <SelectItem value="GHS">Ghanaian Cedi (₵)</SelectItem>
                          <SelectItem value="GNF">Guinean Franc (FG)</SelectItem>
                          <SelectItem value="KES">Kenyan Shilling (KSh)</SelectItem>
                          <SelectItem value="LSL">Lesotho Loti (L)</SelectItem>
                          <SelectItem value="LRD">Liberian Dollar ($)</SelectItem>
                          <SelectItem value="LYD">Libyan Dinar (ل.د)</SelectItem>
                          <SelectItem value="MGA">Malagasy Ariary (Ar)</SelectItem>
                          <SelectItem value="MWK">Malawian Kwacha (MK)</SelectItem>
                          <SelectItem value="MRU">Mauritanian Ouguiya (UM)</SelectItem>
                          <SelectItem value="MUR">Mauritian Rupee (₨)</SelectItem>
                          <SelectItem value="MAD">Moroccan Dirham (د.م.)</SelectItem>
                          <SelectItem value="MZN">Mozambican Metical (MT)</SelectItem>
                          <SelectItem value="NAD">Namibian Dollar ($)</SelectItem>
                          <SelectItem value="NGN">Nigerian Naira (₦)</SelectItem>
                          <SelectItem value="RWF">Rwandan Franc (R₣)</SelectItem>
                          <SelectItem value="STN">São Tomé & Príncipe Dobra (Db)</SelectItem>
                          <SelectItem value="SCR">Seychellois Rupee (₨)</SelectItem>
                          <SelectItem value="SLL">Sierra Leonean Leone (Le)</SelectItem>
                          <SelectItem value="SOS">Somali Shilling (S)</SelectItem>
                          <SelectItem value="ZAR">South African Rand (R)</SelectItem>
                          <SelectItem value="SSP">South Sudanese Pound (£)</SelectItem>
                          <SelectItem value="SDG">Sudanese Pound (ج.س.)</SelectItem>
                          <SelectItem value="TZS">Tanzanian Shilling (TSh)</SelectItem>
                          <SelectItem value="TND">Tunisian Dinar (د.ت)</SelectItem>
                          <SelectItem value="UGX">Ugandan Shilling (USh)</SelectItem>
                          <SelectItem value="ZMW">Zambian Kwacha (ZK)</SelectItem>
                          <SelectItem value="ZWL">Zimbabwean Dollar ($)</SelectItem>
                          <SelectItem value="XAF">Central African CFA franc (FCFA)</SelectItem>
                          <SelectItem value="XOF">West African CFA franc (CFA)</SelectItem>
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel>International Currencies</SelectLabel>
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="EUR">EUR (€)</SelectItem>
                          <SelectItem value="GBP">GBP (£)</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="text-sm text-muted-foreground px-4">
                      Current symbol: <span className="font-bold">{currencySymbol}</span>. This will be used in the Fare Calculator and Community Fares.
                  </p>
                </div>
                 <Separator />
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Legal</h3>
                   <Link href="/privacy" className="flex items-center justify-between rounded-lg border p-4 hover:bg-accent transition-colors">
                        <div className="flex items-center space-x-2">
                           <Shield className="h-5 w-5" />
                           <Label>Privacy Policy</Label>
                        </div>
                        <ArrowLeft className="w-4 h-4 mr-2 transform rotate-180" />
                    </Link>
                </div>
              </div>
            </CardContent>
            <CardFooter>
                <p className="w-full text-center text-xs text-muted-foreground">
                    App Version: {pkg.version}
                </p>
            </CardFooter>
          </Card>
        </div>
      </main>
      <div className="flex-shrink-0 w-full h-[50px] bg-muted flex items-center justify-center text-muted-foreground text-sm border-t">
          Ad Banner
      </div>
    </div>
  );
}
