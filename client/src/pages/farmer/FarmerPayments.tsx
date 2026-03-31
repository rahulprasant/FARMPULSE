import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/AuthContext";
import {
  Wallet, Building2, IndianRupee, CheckCircle, Clock,
  CreditCard, Smartphone, Leaf, Shield, QrCode, Download, RefreshCw
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface BankInfo {
  hasBankAccount: boolean;
  bankAccountName?: string;
  bankIfsc?: string;
  bankAccountLast4?: string;
  razorpayLinked?: boolean;
}

interface PaymentRecord {
  orderId: number;
  productName: string;
  quantity: number;
  amount: number;
  paymentMethod: string;
  paymentId: string;
  consumerName: string;
  paidAt: string;
}

export default function FarmerPayments() {
  const [bankInfo, setBankInfo] = useState<BankInfo | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [totalReceived, setTotalReceived] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  // Bank form
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');

  // UPI form
  const [upiId, setUpiId] = useState('');
  const [savingUpi, setSavingUpi] = useState(false);
  // QR code
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch bank info
      const bankRes = await fetch('/api/distributor/bank-account', { credentials: 'include' });
      if (bankRes.ok) {
        const bankData = await bankRes.json();
        setBankInfo(bankData);
      }

      // Fetch payment history
      const payRes = await fetch('/api/distributor/payment-history', { credentials: 'include' });
      if (payRes.ok) {
        const payData = await payRes.json();
        setPayments(payData.payments || []);
        setTotalReceived(payData.totalReceived || 0);
      }

      // Get current UPI ID from profile
      const profileRes = await fetch('/api/user/profile', { credentials: 'include' });
      if (profileRes.ok) {
        const profile = await profileRes.json();
        setUpiId(profile.upiId || '');
        // Fetch QR code if UPI ID already set
        if (profile.upiId) {
          fetchQrCode();
        }
      }
    } catch (error) {
      console.error('Error fetching payment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchQrCode = async () => {
    setQrLoading(true);
    try {
      const res = await fetch('/api/distributor/upi-qr', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setQrCode(data.qrCode || null);
      } else {
        setQrCode(null);
      }
    } catch (err) {
      console.error('Failed to load QR code:', err);
      setQrCode(null);
    } finally {
      setQrLoading(false);
    }
  };

  const handleDownloadQr = () => {
    if (!qrCode) return;
    const link = document.createElement('a');
    link.href = qrCode;
    link.download = `upi-qr-${user?.name || 'farmer'}.png`;
    link.click();
  };

  const handleSaveBankAccount = async () => {
    if (!accountName.trim() || !accountNumber.trim() || !ifscCode.trim()) {
      toast({ variant: "destructive", title: "Error", description: "All bank details are required" });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/distributor/bank-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          accountName: accountName.trim(),
          accountNumber: accountNumber.trim(),
          ifscCode: ifscCode.trim().toUpperCase(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to save bank account');

      toast({ title: "Bank Account Linked!", description: "You can now receive payments from buyers." });
      setBankInfo(data);
      setAccountName('');
      setAccountNumber('');
      setIfscCode('');
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveUpi = async () => {
    if (!upiId.trim() || !upiId.includes('@')) {
      toast({ variant: "destructive", title: "Invalid UPI ID", description: "Enter a valid UPI ID (e.g., name@upi)" });
      return;
    }

    setSavingUpi(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ upiId: upiId.trim() }),
      });

      if (!res.ok) throw new Error('Failed to save UPI ID');

      toast({ title: "UPI ID Saved!", description: "Consumers can now pay you directly via UPI." });
      // Fetch the QR code after saving UPI ID
      fetchQrCode();
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setSavingUpi(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading payment settings...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Wallet className="h-8 w-8 text-green-600" />
          Payment Settings
        </h1>
        <p className="text-muted-foreground mt-2">
          Set up your payment details to receive money from buyers
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Received</CardTitle>
            <IndianRupee className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">₹{totalReceived.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Payments Received</CardTitle>
            <CheckCircle className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{payments.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Payment Setup</CardTitle>
            <Shield className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              {bankInfo?.hasBankAccount && (
                <Badge className="bg-green-100 text-green-800">Bank ✓</Badge>
              )}
              {upiId && (
                <Badge className="bg-purple-100 text-purple-800">UPI ✓</Badge>
              )}
              {!bankInfo?.hasBankAccount && !upiId && (
                <Badge variant="destructive">Not Set Up</Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="upi" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="upi">
            <Smartphone className="h-4 w-4 mr-2" />
            UPI Setup
          </TabsTrigger>
          <TabsTrigger value="bank">
            <Building2 className="h-4 w-4 mr-2" />
            Bank Account
          </TabsTrigger>
          <TabsTrigger value="history">
            <CreditCard className="h-4 w-4 mr-2" />
            Payment History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upi" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-purple-600" />
                UPI Payment Setup
              </CardTitle>
              <CardDescription>
                Set your UPI ID so consumers can pay you directly via GPay, PhonePe, Paytm, etc.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {upiId && (
                <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                  <p className="text-sm text-purple-700">Current UPI ID: <strong>{upiId}</strong></p>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="upiId">UPI ID</Label>
                <Input
                  id="upiId"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@upi or 9876543210@paytm"
                />
              </div>
              <Button
                onClick={handleSaveUpi}
                disabled={savingUpi}
                className="bg-purple-600 hover:bg-purple-700"
              >
                {savingUpi ? 'Saving...' : 'Save UPI ID'}
              </Button>

              {/* QR Code Preview */}
              {upiId && (
                <div className="mt-6 p-4 bg-white border-2 border-dashed border-purple-300 rounded-xl">
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <QrCode className="h-5 w-5 text-purple-600" />
                    <p className="font-semibold text-purple-800">Your Payment QR Code</p>
                  </div>
                  <div className="flex flex-col items-center">
                    {qrLoading ? (
                      <div className="w-48 h-48 flex items-center justify-center bg-gray-50 rounded-lg">
                        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                      </div>
                    ) : qrCode ? (
                      <>
                        <div className="bg-white p-2 rounded-lg shadow-md border">
                          <img
                            src={qrCode}
                            alt="Your UPI Payment QR Code"
                            className="w-48 h-48 object-contain"
                          />
                        </div>
                        <div className="flex items-center gap-2 mt-3">
                          <Button variant="outline" size="sm" onClick={handleDownloadQr}>
                            <Download className="h-3 w-3 mr-1" /> Download QR
                          </Button>
                          <Button variant="outline" size="sm" onClick={fetchQrCode}>
                            <RefreshCw className="h-3 w-3 mr-1" /> Refresh
                          </Button>
                        </div>
                      </>
                    ) : (
                      <div className="w-48 h-48 flex flex-col items-center justify-center bg-gray-50 rounded-lg border">
                        <QrCode className="h-12 w-12 text-muted-foreground mb-2" />
                        <p className="text-xs text-muted-foreground">Save your UPI ID to generate QR</p>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      Share this QR code with buyers so they can pay you directly
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bank" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-600" />
                Bank Account
              </CardTitle>
              <CardDescription>
                Link your bank account for automated payment settlements
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {bankInfo?.hasBankAccount && (
                <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-sm text-green-700">
                    <CheckCircle className="h-4 w-4 inline mr-1" />
                    Bank account linked: {bankInfo.bankAccountName} (****{bankInfo.bankAccountLast4})
                    {bankInfo.razorpayLinked && <Badge className="ml-2 bg-blue-100 text-blue-700">Razorpay Linked</Badge>}
                  </p>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="accountName">Account Holder Name</Label>
                <Input
                  id="accountName"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Enter your full name as on bank account"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="accountNumber">Account Number</Label>
                <Input
                  id="accountNumber"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Enter bank account number"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ifscCode">IFSC Code</Label>
                <Input
                  id="ifscCode"
                  value={ifscCode}
                  onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                  placeholder="e.g., SBIN0001234"
                />
              </div>
              <Button onClick={handleSaveBankAccount} disabled={saving} className="bg-blue-600 hover:bg-blue-700">
                {saving ? 'Saving...' : bankInfo?.hasBankAccount ? 'Update Bank Account' : 'Link Bank Account'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>Payments received from buyers for your products</CardDescription>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <div className="text-center py-8">
                  <IndianRupee className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">No payments received yet</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Payments will appear here after buyers pay for your products
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {payments.map((payment) => (
                    <div key={payment.orderId} className="flex justify-between items-center p-4 border rounded-lg hover:bg-muted/50">
                      <div>
                        <p className="font-semibold">{payment.productName}</p>
                        <p className="text-sm text-muted-foreground">
                          {payment.quantity} kg × Buyer: {payment.consumerName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {payment.paymentMethod} • {payment.paidAt ? new Date(payment.paidAt).toLocaleString() : 'N/A'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600">₹{payment.amount.toFixed(2)}</p>
                        <Badge className="bg-green-100 text-green-800">Received</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
