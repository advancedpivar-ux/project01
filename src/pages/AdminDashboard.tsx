import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Gift,
  Users,
  QrCode,
  Plus,
  Edit,
  Trash2,
  LogOut,
  CheckCircle,
  Award,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { isAdminAuthenticated, clearAdminSession } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';
import PromotionForm from '@/components/PromotionForm';
import CustomerForm from '@/components/CustomerForm';
import QRScanner from '@/components/QRScanner';
import LoyaltyCard from '@/components/LoyaltyCard';
import { QRCodeSVG } from 'qrcode.react';

interface Promotion {
  id: string;
  gift_name: string;
  product_name: string;
  required_purchases: number;
  gift_image_url: string | null;
  background_image_url: string | null;
  is_active: boolean;
}

interface Customer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  qr_code: string;
}

interface LoyaltyCardData {
  id: string;
  customer_id: string;
  promotion_id: string;
  current_purchases: number;
  is_completed: boolean;
  is_gift_claimed: boolean;
  customers: Customer;
  promotions: Promotion;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'promotions' | 'customers' | 'scanner'>('promotions');
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loyaltyCards, setLoyaltyCards] = useState<LoyaltyCardData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Dialog states
  const [isPromotionDialogOpen, setIsPromotionDialogOpen] = useState(false);
  const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isQRDialogOpen, setIsQRDialogOpen] = useState(false);
  const [isCardDialogOpen, setIsCardDialogOpen] = useState(false);

  const [selectedPromotion, setSelectedPromotion] = useState<Promotion | null>(null);
  const [selectedCard, setSelectedCard] = useState<LoyaltyCardData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'promotion' | 'customer'; id: string } | null>(null);
  const [selectedQRCode, setSelectedQRCode] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdminAuthenticated()) {
      navigate('/admin-bbd');
      return;
    }
    fetchData();
  }, [navigate]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [promotionsRes, cardsRes] = await Promise.all([
        supabase.from('promotions').select('*').order('created_at', { ascending: false }),
        supabase.from('loyalty_cards').select('*, customers(*), promotions(*)').order('created_at', { ascending: false }),
      ]);

      if (promotionsRes.error) throw promotionsRes.error;
      if (cardsRes.error) throw cardsRes.error;

      setPromotions(promotionsRes.data || []);
      setLoyaltyCards(cardsRes.data as LoyaltyCardData[] || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Erro ao carregar dados',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    clearAdminSession();
    navigate('/admin-bbd');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;

    try {
      if (deleteTarget.type === 'promotion') {
        const { error } = await supabase
          .from('promotions')
          .delete()
          .eq('id', deleteTarget.id);
        if (error) throw error;
        toast({ title: 'Promoção excluída com sucesso!' });
      } else {
        const { error } = await supabase
          .from('customers')
          .delete()
          .eq('id', deleteTarget.id);
        if (error) throw error;
        toast({ title: 'Cliente excluído com sucesso!' });
      }
      fetchData();
    } catch (error) {
      console.error('Error deleting:', error);
      toast({
        title: 'Erro ao excluir',
        variant: 'destructive',
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setDeleteTarget(null);
    }
  };

  const handleQRScan = async (qrCode: string) => {
    setIsScannerOpen(false);

    try {
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('qr_code', qrCode)
        .maybeSingle();

      if (customerError) throw customerError;

      if (!customer) {
        toast({
          title: 'Cliente não encontrado',
          description: 'QR Code não reconhecido.',
          variant: 'destructive',
        });
        return;
      }

      const { data: card, error: cardError } = await supabase
        .from('loyalty_cards')
        .select('*, customers(*), promotions(*)')
        .eq('customer_id', customer.id)
        .maybeSingle();

      if (cardError) throw cardError;

      if (!card) {
        toast({
          title: 'Cartão não encontrado',
          variant: 'destructive',
        });
        return;
      }

      setSelectedCard(card as LoyaltyCardData);
      setIsCardDialogOpen(true);
    } catch (error) {
      console.error('Error scanning QR:', error);
      toast({
        title: 'Erro ao escanear',
        variant: 'destructive',
      });
    }
  };

  const handleRegisterPurchase = async () => {
    if (!selectedCard) return;

    if (selectedCard.is_gift_claimed) {
      toast({
        title: 'Cartão encerrado',
        description: 'Este cartão já foi finalizado.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const newPurchaseCount = selectedCard.current_purchases + 1;
      const isNowComplete = newPurchaseCount >= selectedCard.promotions.required_purchases;

      const { error: updateError } = await supabase
        .from('loyalty_cards')
        .update({
          current_purchases: newPurchaseCount,
          is_completed: isNowComplete,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedCard.id);

      if (updateError) throw updateError;

      // Register purchase history
      await supabase.from('purchase_history').insert({
        loyalty_card_id: selectedCard.id,
        registered_by: 'admin',
      });

      toast({
        title: 'Compra registrada!',
        description: isNowComplete
          ? '🎉 Cliente completou o cartão!'
          : `${newPurchaseCount}/${selectedCard.promotions.required_purchases} compras`,
      });

      setSelectedCard({
        ...selectedCard,
        current_purchases: newPurchaseCount,
        is_completed: isNowComplete,
      });

      fetchData();
    } catch (error) {
      console.error('Error registering purchase:', error);
      toast({
        title: 'Erro ao registrar compra',
        variant: 'destructive',
      });
    }
  };

  const handleClaimGift = async () => {
    if (!selectedCard) return;

    try {
      const { error } = await supabase
        .from('loyalty_cards')
        .update({
          is_gift_claimed: true,
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedCard.id);

      if (error) throw error;

      toast({
        title: 'Brinde entregue!',
        description: 'O cartão foi finalizado com sucesso.',
      });

      setIsCardDialogOpen(false);
      setSelectedCard(null);
      fetchData();
    } catch (error) {
      console.error('Error claiming gift:', error);
      toast({
        title: 'Erro ao finalizar cartão',
        variant: 'destructive',
      });
    }
  };

  const tabs = [
    { id: 'promotions', label: 'Promoções', icon: Gift },
    { id: 'customers', label: 'Clientes', icon: Users },
    { id: 'scanner', label: 'Registrar', icon: QrCode },
  ] as const;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-premium border-b border-border sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
                <Gift className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-primary-foreground">
                  Dashboard Admin
                </h1>
                <p className="text-xs text-primary-foreground/60">
                  Gerenciamento de Fidelidade
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-card border-b border-border">
        <div className="container mx-auto px-4">
          <div className="flex">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary text-primary font-medium'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex items-center justify-center min-h-[300px]">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Promotions Tab */}
            {activeTab === 'promotions' && (
              <div className="animate-fade-in">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-2xl font-semibold">Promoções</h2>
                  <Button
                    onClick={() => {
                      setSelectedPromotion(null);
                      setIsPromotionDialogOpen(true);
                    }}
                    className="btn-gold"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Nova Promoção
                  </Button>
                </div>

                {promotions.length === 0 ? (
                  <div className="card-premium p-8 text-center">
                    <Gift className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">Nenhuma promoção cadastrada</p>
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {promotions.map((promo) => (
                      <div key={promo.id} className="card-premium overflow-hidden">
                        {promo.gift_image_url && (
                          <div className="aspect-video bg-muted">
                            <img
                              src={promo.gift_image_url}
                              alt={promo.gift_name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <h3 className="font-display text-lg font-semibold">
                              {promo.gift_name}
                            </h3>
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                promo.is_active
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {promo.is_active ? 'Ativa' : 'Inativa'}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground mb-4">
                            {promo.required_purchases}x {promo.product_name}
                          </p>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedPromotion(promo);
                                setIsPromotionDialogOpen(true);
                              }}
                              className="flex-1"
                            >
                              <Edit className="w-4 h-4 mr-1" />
                              Editar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setDeleteTarget({ type: 'promotion', id: promo.id });
                                setIsDeleteDialogOpen(true);
                              }}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Customers Tab */}
            {activeTab === 'customers' && (
              <div className="animate-fade-in">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-2xl font-semibold">Clientes</h2>
                  {promotions.length > 0 && (
                    <Button
                      onClick={() => setIsCustomerDialogOpen(true)}
                      className="btn-gold"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Novo Cliente
                    </Button>
                  )}
                </div>

                {loyaltyCards.length === 0 ? (
                  <div className="card-premium p-8 text-center">
                    <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">Nenhum cliente cadastrado</p>
                    {promotions.length === 0 && (
                      <p className="text-sm text-muted-foreground mt-2">
                        Crie uma promoção primeiro para cadastrar clientes
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {loyaltyCards.map((card) => (
                      <div key={card.id} className="card-premium p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="font-semibold text-foreground">
                              {card.customers.name}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {card.promotions.gift_name}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            {card.is_gift_claimed ? (
                              <span className="px-2 py-1 rounded-full text-xs bg-muted text-muted-foreground">
                                Finalizado
                              </span>
                            ) : card.is_completed ? (
                              <span className="px-2 py-1 rounded-full text-xs bg-primary/10 text-primary font-medium">
                                Pronto!
                              </span>
                            ) : (
                              <span className="text-sm font-medium text-foreground">
                                {card.current_purchases}/{card.promotions.required_purchases}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Progress bar */}
                        <div className="h-2 bg-muted rounded-full overflow-hidden mb-4">
                          <div
                            className={`h-full rounded-full transition-all ${
                              card.is_gift_claimed
                                ? 'bg-muted-foreground'
                                : card.is_completed
                                ? 'animate-shimmer'
                                : 'bg-primary'
                            }`}
                            style={{
                              width: `${Math.min(
                                (card.current_purchases / card.promotions.required_purchases) * 100,
                                100
                              )}%`,
                            }}
                          />
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedQRCode(card.customers.qr_code);
                              setIsQRDialogOpen(true);
                            }}
                            className="flex-1"
                          >
                            <QrCode className="w-4 h-4 mr-1" />
                            QR Code
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setDeleteTarget({ type: 'customer', id: card.customers.id });
                              setIsDeleteDialogOpen(true);
                            }}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Scanner Tab */}
            {activeTab === 'scanner' && (
              <div className="animate-fade-in max-w-md mx-auto text-center">
                <div className="card-premium p-8">
                  <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
                    <QrCode className="w-10 h-10 text-primary-foreground" />
                  </div>
                  <h2 className="font-display text-2xl font-semibold mb-2">
                    Registrar Compra
                  </h2>
                  <p className="text-muted-foreground mb-6">
                    Escaneie o QR Code do cliente para registrar uma nova compra
                  </p>
                  <Button
                    onClick={() => setIsScannerOpen(true)}
                    className="btn-gold w-full text-lg py-6"
                  >
                    <QrCode className="w-5 h-5 mr-2" />
                    Abrir Scanner
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Promotion Dialog */}
      <Dialog open={isPromotionDialogOpen} onOpenChange={setIsPromotionDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">
              {selectedPromotion ? 'Editar Promoção' : 'Nova Promoção'}
            </DialogTitle>
          </DialogHeader>
          <PromotionForm
            promotion={selectedPromotion}
            onSuccess={() => {
              setIsPromotionDialogOpen(false);
              fetchData();
            }}
            onCancel={() => setIsPromotionDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Customer Dialog */}
      <Dialog open={isCustomerDialogOpen} onOpenChange={setIsCustomerDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Novo Cliente</DialogTitle>
          </DialogHeader>
          <CustomerForm
            promotionId={promotions[0]?.id || ''}
            onSuccess={() => {
              setIsCustomerDialogOpen(false);
              fetchData();
            }}
            onCancel={() => setIsCustomerDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* QR Code Dialog */}
      <Dialog open={isQRDialogOpen} onOpenChange={setIsQRDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-center">QR Code do Cliente</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center p-4">
            {selectedQRCode && (
              <div className="p-4 bg-white rounded-lg">
                <QRCodeSVG value={selectedQRCode} size={200} />
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-4 text-center break-all">
              {selectedQRCode}
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Card Detail Dialog */}
      <Dialog open={isCardDialogOpen} onOpenChange={setIsCardDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Cartão do Cliente</DialogTitle>
          </DialogHeader>
          {selectedCard && (
            <div className="space-y-4">
              <LoyaltyCard
                giftName={selectedCard.promotions.gift_name}
                productName={selectedCard.promotions.product_name}
                currentPurchases={selectedCard.current_purchases}
                requiredPurchases={selectedCard.promotions.required_purchases}
                giftImageUrl={selectedCard.promotions.gift_image_url || undefined}
                isCompleted={selectedCard.is_completed}
                isGiftClaimed={selectedCard.is_gift_claimed}
                customerName={selectedCard.customers.name}
              />

              {!selectedCard.is_gift_claimed && (
                <div className="flex gap-3">
                  <Button
                    onClick={handleRegisterPurchase}
                    className="flex-1 btn-gold"
                    disabled={selectedCard.is_completed}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    +1 Compra
                  </Button>
                  {selectedCard.is_completed && (
                    <Button
                      onClick={handleClaimGift}
                      variant="outline"
                      className="flex-1 border-primary text-primary hover:bg-primary hover:text-primary-foreground"
                    >
                      <Award className="w-4 h-4 mr-2" />
                      Entregar Brinde
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.type === 'promotion'
                ? 'Tem certeza que deseja excluir esta promoção? Esta ação não pode ser desfeita.'
                : 'Tem certeza que deseja excluir este cliente? Todos os dados do cartão serão perdidos.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* QR Scanner */}
      <QRScanner
        isOpen={isScannerOpen}
        onScan={handleQRScan}
        onClose={() => setIsScannerOpen(false)}
      />
    </div>
  );
};

export default AdminDashboard;
