import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Upload, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const promotionSchema = z.object({
  gift_name: z.string().min(1, 'Nome do brinde é obrigatório').max(100),
  product_name: z.string().min(1, 'Nome do produto é obrigatório').max(100),
  required_purchases: z.number().min(1, 'Mínimo 1 compra').max(50, 'Máximo 50 compras'),
});

type PromotionFormData = z.infer<typeof promotionSchema>;

interface PromotionFormProps {
  promotion?: {
    id: string;
    gift_name: string;
    product_name: string;
    required_purchases: number;
    gift_image_url?: string | null;
    background_image_url?: string | null;
  } | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const PromotionForm = ({ promotion, onSuccess, onCancel }: PromotionFormProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [giftImage, setGiftImage] = useState<File | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<File | null>(null);
  const [giftImagePreview, setGiftImagePreview] = useState<string | null>(null);
  const [backgroundImagePreview, setBackgroundImagePreview] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<PromotionFormData>({
    resolver: zodResolver(promotionSchema),
    defaultValues: {
      gift_name: promotion?.gift_name || '',
      product_name: promotion?.product_name || '',
      required_purchases: promotion?.required_purchases || 10,
    },
  });

  useEffect(() => {
    if (promotion) {
      reset({
        gift_name: promotion.gift_name,
        product_name: promotion.product_name,
        required_purchases: promotion.required_purchases,
      });
      setGiftImagePreview(promotion.gift_image_url || null);
      setBackgroundImagePreview(promotion.background_image_url || null);
    }
  }, [promotion, reset]);

  const uploadImage = async (file: File, folder: string): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('images')
      .upload(fileName, file);

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return null;
    }

    const { data } = supabase.storage.from('images').getPublicUrl(fileName);
    return data.publicUrl;
  };

  const handleImageChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setImage: (file: File | null) => void,
    setPreview: (url: string | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: PromotionFormData) => {
    setIsLoading(true);

    try {
      let giftImageUrl = promotion?.gift_image_url || null;
      let backgroundImageUrl = promotion?.background_image_url || null;

      if (giftImage) {
        giftImageUrl = await uploadImage(giftImage, 'gifts');
      }

      if (backgroundImage) {
        backgroundImageUrl = await uploadImage(backgroundImage, 'backgrounds');
      }

      const promotionData = {
        gift_name: data.gift_name,
        product_name: data.product_name,
        required_purchases: data.required_purchases,
        gift_image_url: giftImageUrl,
        background_image_url: backgroundImageUrl,
        updated_at: new Date().toISOString(),
      };

      if (promotion) {
        const { error } = await supabase
          .from('promotions')
          .update(promotionData)
          .eq('id', promotion.id);

        if (error) throw error;
        toast({ title: 'Promoção atualizada com sucesso!' });
      } else {
        const { error } = await supabase.from('promotions').insert(promotionData);

        if (error) throw error;
        toast({ title: 'Promoção criada com sucesso!' });
      }

      onSuccess();
    } catch (error) {
      console.error('Error saving promotion:', error);
      toast({
        title: 'Erro ao salvar promoção',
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
        <Label htmlFor="gift_name">Nome do Brinde</Label>
        <Input
          id="gift_name"
          {...register('gift_name')}
          placeholder="Ex: Café Grátis"
          className="input-premium"
        />
        {errors.gift_name && (
          <p className="text-sm text-destructive">{errors.gift_name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="product_name">Produto para Compra</Label>
        <Input
          id="product_name"
          {...register('product_name')}
          placeholder="Ex: Café Espresso"
          className="input-premium"
        />
        {errors.product_name && (
          <p className="text-sm text-destructive">{errors.product_name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="required_purchases">Compras Necessárias</Label>
        <Input
          id="required_purchases"
          type="number"
          {...register('required_purchases', { valueAsNumber: true })}
          min={1}
          max={50}
          className="input-premium"
        />
        {errors.required_purchases && (
          <p className="text-sm text-destructive">{errors.required_purchases.message}</p>
        )}
      </div>

      {/* Gift Image Upload */}
      <div className="space-y-2">
        <Label>Imagem do Brinde</Label>
        <div className="relative">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleImageChange(e, setGiftImage, setGiftImagePreview)}
            className="hidden"
            id="gift-image"
          />
          <label
            htmlFor="gift-image"
            className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors bg-muted/30"
          >
            {giftImagePreview ? (
              <div className="relative w-full h-full">
                <img
                  src={giftImagePreview}
                  alt="Gift preview"
                  className="w-full h-full object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setGiftImage(null);
                    setGiftImagePreview(null);
                  }}
                  className="absolute top-2 right-2 p-1 bg-destructive text-destructive-foreground rounded-full"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">Clique para enviar</span>
              </div>
            )}
          </label>
        </div>
      </div>

      {/* Background Image Upload */}
      <div className="space-y-2">
        <Label>Imagem de Fundo (Página Inicial)</Label>
        <div className="relative">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleImageChange(e, setBackgroundImage, setBackgroundImagePreview)}
            className="hidden"
            id="background-image"
          />
          <label
            htmlFor="background-image"
            className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors bg-muted/30"
          >
            {backgroundImagePreview ? (
              <div className="relative w-full h-full">
                <img
                  src={backgroundImagePreview}
                  alt="Background preview"
                  className="w-full h-full object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setBackgroundImage(null);
                    setBackgroundImagePreview(null);
                  }}
                  className="absolute top-2 right-2 p-1 bg-destructive text-destructive-foreground rounded-full"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">Clique para enviar</span>
              </div>
            )}
          </label>
        </div>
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
          {promotion ? 'Salvar Alterações' : 'Criar Promoção'}
        </Button>
      </div>
    </form>
  );
};

export default PromotionForm;
