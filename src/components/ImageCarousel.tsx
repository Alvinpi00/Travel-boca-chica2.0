import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';

interface ImageCarouselProps {
  images: string[];
  autoPlay?: boolean;
  autoPlayInterval?: number;
  className?: string;
  showControls?: boolean;
  showIndicators?: boolean;
  alt?: string;
}

export const ImageCarousel: React.FC<ImageCarouselProps> = ({
  images,
  autoPlay = true,
  autoPlayInterval = 4000,
  className = "h-48 w-full",
  showControls = true,
  showIndicators = true,
  alt = 'Paisaje de Boca Chica y el Golfo de Chiriquí',
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0); // -1 for left, 1 for right

  const validImages = images.filter(img => typeof img === 'string' && img.trim() !== '');

  useEffect(() => {
    setCurrentIndex(0);
  }, [images]);

  useEffect(() => {
    if (!autoPlay || validImages.length <= 1) return;

    const timer = setInterval(() => {
      setDirection(1);
      setCurrentIndex((prevIndex) => (prevIndex + 1) % validImages.length);
    }, autoPlayInterval);

    return () => clearInterval(timer);
  }, [autoPlay, autoPlayInterval, validImages.length]);

  if (validImages.length === 0) {
    return (
      <div className={`${className} bg-slate-100 flex flex-col items-center justify-center text-slate-400 gap-2 border border-slate-200 rounded-lg`}>
        <ImageIcon size={28} className="stroke-1.5 animate-pulse" />
        <span className="text-[10px] font-semibold tracking-wider uppercase">Sin imágenes</span>
      </div>
    );
  }

  const handleNext = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setDirection(1);
    setCurrentIndex((prev) => (prev + 1) % validImages.length);
  };

  const handlePrev = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + validImages.length) % validImages.length);
  };

  const handleDotClick = (index: number, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setDirection(index > currentIndex ? 1 : -1);
    setCurrentIndex(index);
  };

  // Animation variants for smooth sliding/fading transition
  const variants = {
    enter: (dir: number) => ({
      x: dir > 0 ? '100%' : '-100%',
      opacity: 0,
      scale: 1.02
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: {
        x: { type: 'spring', stiffness: 300, damping: 30 },
        opacity: { duration: 0.35 }
      }
    },
    exit: (dir: number) => ({
      x: dir > 0 ? '-100%' : '100%',
      opacity: 0,
      scale: 0.98,
      transition: {
        x: { type: 'spring', stiffness: 300, damping: 30 },
        opacity: { duration: 0.25 }
      }
    })
  };

  return (
    <div className={`relative overflow-hidden group select-none ${className}`}>
      {/* Slider Container */}
      <div className="absolute inset-0 w-full h-full bg-slate-900">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.img
            key={currentIndex}
            src={validImages[currentIndex]}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            className="w-full h-full object-cover pointer-events-none"
            loading={currentIndex === 0 ? 'eager' : 'lazy'}
            referrerPolicy="no-referrer"
            alt={alt}
          />
        </AnimatePresence>
      </div>

      {/* Navigation Buttons */}
      {showControls && validImages.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 focus:outline-none backdrop-blur-sm z-10 cursor-pointer"
            title="Anterior"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 focus:outline-none backdrop-blur-sm z-10 cursor-pointer"
            title="Siguiente"
          >
            <ChevronRight size={16} />
          </button>
        </>
      )}

      {/* Pagination Dots */}
      {showIndicators && validImages.length > 1 && (
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10 px-2 py-1 rounded-full bg-black/25 backdrop-blur-[2px]">
          {validImages.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => handleDotClick(idx, e)}
              className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                idx === currentIndex
                  ? 'bg-white scale-125 w-2.5'
                  : 'bg-white/50 hover:bg-white/80'
              }`}
              title={`Ver imagen ${idx + 1}`}
            />
          ))}
        </div>
      )}

      {/* Top indicator bar */}
      {showIndicators && validImages.length > 1 && (
        <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/40 backdrop-blur-sm text-[10px] text-white font-mono font-medium tracking-wider z-10">
          {currentIndex + 1} / {validImages.length}
        </div>
      )}
    </div>
  );
};
