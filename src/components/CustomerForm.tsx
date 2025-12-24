import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const customerSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(100),
  phone: z.string().optional(),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
});

type CustomerFormData = z.infer<typeof customerSchema>;

interface CustomerFormProps {
  promotionId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

const CustomerForm = ({ promotionId, onSuccess, onCancel }: CustomerFormProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CustomerFormData>({
    resolver: zodResolver(customerSchema),
  });

  const generateQRCode = () => {
    return `LOYALTY-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  };

  const onSubmit = async (data: CustomerFormData) => {
    setIsLoading(true);

    try {
      const qrCode = generateQRCode();

      // Create customer
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .insert({
          name: data.name,
          phone: data.phone || null,
          email: data.email || null,
          qr_code: qrCode,
        })
        .select()
        .single();

      if (customerError) throw customerError;

      // Create loyalty card
      const { error: cardError } = await supabase.from('loyalty_cards').insert({
        customer_id: customer.id,
        promotion_id: promotionId,
        current_purchases: 0,
      });

      if (cardError) throw cardError;

      toast({ title: 'Cliente cadastrado com sucesso!' });
      onSuccess();
    } catch (error) {
      console.error('Error creating customer:', error);
      toast({
        title: 'Erro ao cadastrar cliente',
        description: 'Tente novamente mais tarde.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="name">Nome do Cliente</Label>
        <Input
          id="name"
          {...register('name')}
          placeholder="Nome completo"
          className="input-premium"
        />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">Telefone (opcional)</Label>
        <Input
          id="phone"
          {...register('phone')}
          placeholder="(00) 00000-0000"
          className="input-premium"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email (opcional)</Label>
        <Input
          id="email"
          type="email"
          {...register('email')}
          placeholder="email@exemplo.com"
          className="input-premium"
        />
        {errors.email && (
          <p className="text-sm text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="flex gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
          disabled={isLoading}
        >
          Cancelar
        </Button>
        <Button type="submit" className="flex-1 btn-gold" disabled={isLoading}>
          {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Cadastrar Cliente
        </Button>
      </div>
    </form>
  );
};

export default CustomerForm;
