import { useState, useEffect } from 'react';
import { QrCode, Gift, Star, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import QRScanner from '@/components/QRScanner';
import LoyaltyCard from '@/components/LoyaltyCard';

interface Promotion {
  id: string;
  gift_name: string;
  product_name: string;
  required_purchases: number;
  gift_image_url: string | null;
  background_image_url: string | null;
}

interface CustomerCardData {
  customer: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    qr_code: string;
  };
  card: {
    id: string;
    current_purchases: number;
    is_completed: boolean;
    is_gift_claimed: boolean;
  };
  promotion: Promotion;
}

const Index = () => {
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [customerData, setCustomerData] = useState<CustomerCardData | null>(null);
  const [activePromotion, setActivePromotion] = useState<Promotion | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchActivePromotion();
  }, []);

  const fetchActivePromotion = async () => {
    try {
      const { data, error } = await supabase
        .from('promotions')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      setActivePromotion(data);
    } catch (error) {
      console.error('Error fetching promotion:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQRScan = async (qrCode: string) => {
    setIsScannerOpen(false);

    try {
      // Find customer by QR code
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('qr_code', qrCode)
        .maybeSingle();

      if (customerError) throw customerError;

      if (!customer) {
        setCustomerData(null);
        return;
      }

      // Find loyalty card
      const { data: card, error: cardError } = await supabase
        .from('loyalty_cards')
        .select('*, promotions(*)')
        .eq('customer_id', customer.id)
        .maybeSingle();

      if (cardError) throw cardError;

      if (!card) {
        setCustomerData(null);
        return;
      }

      setCustomerData({
        customer,
        card: {
          id: card.id,
          current_purchases: card.current_purchases,
          is_completed: card.is_completed,
          is_gift_claimed: card.is_gift_claimed,
        },
        promotion: card.promotions as Promotion,
      });
    } catch (error) {
      console.error('Error scanning QR:', error);
    }
  };

  const backgroundStyle = activePromotion?.background_image_url
    ? {
        backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.4), rgba(0,0,0,0.7)), url(${activePromotion.background_image_url})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : {};

  return (
    <div
      className="min-h-screen flex flex-col"
      style={backgroundStyle}
    >
      {/* Header */}
      <header className="bg-card/95 backdrop-blur-md border-b border-border sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
              <Gift className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="font-display text-2xl font-bold text-gradient-gold">
              Fidelidade
            </h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : customerData ? (
          /* Customer Card View */
          <div className="max-w-md mx-auto animate-fade-in">
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-card/90 backdrop-blur rounded-full border border-border">
                <User className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-foreground">
                  {customerData.customer.name}
                </span>
              </div>
            </div>

            <LoyaltyCard
              giftName={customerData.promotion.gift_name}
              productName={customerData.promotion.product_name}
              currentPurchases={customerData.card.current_purchases}
              requiredPurchases={customerData.promotion.required_purchases}
              giftImageUrl={customerData.promotion.gift_image_url || undefined}
              isCompleted={customerData.card.is_completed}
              isGiftClaimed={customerData.card.is_gift_claimed}
              customerName={customerData.customer.name}
            />

            <Button
              onClick={() => setCustomerData(null)}
              variant="outline"
              className="w-full mt-6 bg-card/90 backdrop-blur"
            >
              Escanear Outro Cartão
            </Button>
          </div>
        ) : (
          /* Scan Prompt */
          <div className="max-w-md mx-auto text-center">
            <div className="card-premium p-8 animate-fade-in">
              {/* Icon */}
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold animate-pulse-gold">
                <QrCode className="w-12 h-12 text-primary-foreground" />
              </div>

              {/* Title */}
              <h2 className="font-display text-2xl font-bold text-foreground mb-2">
                Consulte seu Cartão
              </h2>
              <p className="text-muted-foreground mb-6">
                Escaneie o QR Code do seu cartão fidelidade para ver seu progresso
              </p>

              {/* Scan Button */}
              <Button
                onClick={() => setIsScannerOpen(true)}
                className="btn-gold w-full text-lg py-6"
              >
                <QrCode className="w-5 h-5 mr-2" />
                Escanear QR Code
              </Button>

              {/* Current Promotion Preview */}
              {activePromotion && (
                <div className="mt-8 pt-6 border-t border-border">
                  <div className="flex items-center gap-2 justify-center mb-3">
                    <Star className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                      Promoção Ativa
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    {activePromotion.gift_name}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Compre {activePromotion.required_purchases}x {activePromotion.product_name}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-card/95 backdrop-blur-md border-t border-border py-4">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Sistema de Fidelidade
          </p>
        </div>
      </footer>

      {/* QR Scanner Modal */}
      <QRScanner
        isOpen={isScannerOpen}
        onScan={handleQRScan}
        onClose={() => setIsScannerOpen(false)}
      />
    </div>
  );
};

export default Index;
