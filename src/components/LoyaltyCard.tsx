import { Gift, CheckCircle2, Circle, Star } from 'lucide-react';

interface LoyaltyCardProps {
  giftName: string;
  productName: string;
  currentPurchases: number;
  requiredPurchases: number;
  giftImageUrl?: string;
  isCompleted?: boolean;
  isGiftClaimed?: boolean;
  customerName?: string;
}

const LoyaltyCard = ({
  giftName,
  productName,
  currentPurchases,
  requiredPurchases,
  giftImageUrl,
  isCompleted = false,
  isGiftClaimed = false,
  customerName,
}: LoyaltyCardProps) => {
  const progress = Math.min((currentPurchases / requiredPurchases) * 100, 100);
  const canClaimGift = currentPurchases >= requiredPurchases && !isGiftClaimed;

  return (
    <div className={`card-premium overflow-hidden transition-all duration-500 ${isGiftClaimed ? 'opacity-60 grayscale' : ''}`}>
      {/* Header */}
      <div className="bg-gradient-gold p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMtOS45NDEgMC0xOCA4LjA1OS0xOCAxOHM4LjA1OSAxOCAxOCAxOCAxOC04LjA1OSAxOC0xOC04LjA1OS0xOC0xOC0xOHptMCAzMmMtNy43MzIgMC0xNC02LjI2OC0xNC0xNHM2LjI2OC0xNCAxNC0xNCAxNCA2LjI2OCAxNCAxNC02LjI2OCAxNC0xNCAxNHoiIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iLjA1Ii8+PC9nPjwvc3ZnPg==')] opacity-30" />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-primary-foreground/80 text-xs font-medium uppercase tracking-wider">
              Cartão Fidelidade
            </p>
            {customerName && (
              <p className="text-primary-foreground font-display text-lg font-semibold mt-1">
                {customerName}
              </p>
            )}
          </div>
          <div className="w-12 h-12 rounded-full bg-primary-foreground/20 flex items-center justify-center">
            {canClaimGift ? (
              <Star className="w-6 h-6 text-primary-foreground animate-pulse" />
            ) : (
              <Gift className="w-6 h-6 text-primary-foreground" />
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-5">
        {/* Gift Image */}
        {giftImageUrl && (
          <div className="mb-4 rounded-lg overflow-hidden aspect-video bg-muted">
            <img
              src={giftImageUrl}
              alt={giftName}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Gift Info */}
        <div className="mb-4">
          <h4 className="font-display text-xl font-semibold text-foreground">
            {giftName}
          </h4>
          <p className="text-muted-foreground text-sm mt-1">
            Compre <span className="font-semibold text-primary">{requiredPurchases}x</span> {productName}
          </p>
        </div>

        {/* Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-muted-foreground">Progresso</span>
            <span className="font-semibold text-foreground">
              {currentPurchases}/{requiredPurchases}
            </span>
          </div>
          <div className="h-3 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                canClaimGift ? 'animate-shimmer' : 'bg-primary'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Purchase Circles */}
        <div className="flex flex-wrap gap-2 justify-center">
          {Array.from({ length: requiredPurchases }).map((_, index) => (
            <div
              key={index}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                index < currentPurchases
                  ? 'bg-primary text-primary-foreground shadow-gold scale-100'
                  : 'bg-muted text-muted-foreground scale-90'
              }`}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {index < currentPurchases ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <Circle className="w-5 h-5" />
              )}
            </div>
          ))}
        </div>

        {/* Status Messages */}
        {isGiftClaimed && (
          <div className="mt-4 p-3 bg-muted rounded-lg text-center">
            <p className="text-sm font-medium text-muted-foreground">
              🎉 Brinde já resgatado
            </p>
          </div>
        )}

        {canClaimGift && (
          <div className="mt-4 p-3 bg-primary/10 border border-primary/20 rounded-lg text-center animate-pulse-gold">
            <p className="text-sm font-semibold text-primary">
              🎁 Parabéns! Seu brinde está disponível!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoyaltyCard;
