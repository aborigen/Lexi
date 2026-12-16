
"use client";

import React, { useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { WordLevel } from '@/lib/levels';
import { t } from '@/lib/translations';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { LayoutGrid, CheckCircle2, Lock, Flag, Hash } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LevelListProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  levels: WordLevel[];
  currentIndex: number;
  maxLevelReached: number;
  onSelectLevel: (index: number) => void;
  lang: string;
}

export function LevelList({ isOpen, onOpenChange, levels, currentIndex, maxLevelReached, onSelectLevel, lang }: LevelListProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const activeLevelRef = useRef<HTMLButtonElement>(null);

  // Auto-scroll to active level when opened
  useEffect(() => {
    if (isOpen && activeLevelRef.current) {
      setTimeout(() => {
        activeLevelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [isOpen]);

  const solvedCount = Math.min(maxLevelReached, levels.length);
  const progressPercent = (solvedCount / levels.length) * 100;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="w-[94vw] max-w-[460px] rounded-[3rem] p-0 overflow-hidden glass border-white/80 shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col max-h-[85vh]">
        <div className="p-7 pb-4">
          <DialogHeader className="mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-primary/10 border border-primary/20">
                  <LayoutGrid className="w-5 h-5 text-primary" />
                </div>
                <DialogTitle className="text-xl font-black uppercase italic tracking-tighter text-foreground">
                  {t('level_list', lang)}
                </DialogTitle>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-black uppercase tracking-widest opacity-40">
                  {t('found', lang)}
                </span>
                <span className="text-sm font-black text-primary">
                  {solvedCount} / {levels.length}
                </span>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-2">
            <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest opacity-60 px-1">
              <span>{Math.round(progressPercent)}% {t('level_completed_sub', lang)}</span>
              <Flag className="w-3 h-3" />
            </div>
            <Progress value={progressPercent} className="h-1.5 bg-white/20" />
          </div>
        </div>

        <ScrollArea ref={scrollAreaRef} className="flex-1 px-7 pb-7 custom-scrollbar">
          <div className="grid grid-cols-2 gap-3 pb-4">
            {levels.map((level, index) => {
              const isActive = index === currentIndex;
              const isLocked = index > maxLevelReached;
              const isSolved = index < maxLevelReached;
              
              // Sort letters for a clean display in the list
              const sortedLetters = [...level.letters].sort((a, b) => a.localeCompare(b, lang));

              return (
                <Button
                  key={index}
                  ref={isActive ? activeLevelRef : null}
                  variant="ghost"
                  disabled={isLocked}
                  onClick={() => {
                    if (!isLocked) {
                      onSelectLevel(index);
                      onOpenChange(false);
                    }
                  }}
                  className={cn(
                    "h-auto flex flex-col items-start p-4 rounded-[1.75rem] border transition-all duration-300 gap-2 relative overflow-hidden group",
                    isActive 
                      ? 'bg-primary/20 border-primary/50 shadow-lg scale-[1.02] ring-2 ring-primary/20' 
                      : isSolved 
                        ? 'bg-white/60 border-white/80 hover:bg-white/80' 
                        : 'bg-white/30 border-white/40 hover:bg-white/50',
                    isLocked && "opacity-40 grayscale-[0.5] cursor-not-allowed border-dashed bg-black/5"
                  )}
                >
                  <div className="w-full flex justify-between items-center">
                    <span className="text-[9px] font-black uppercase tracking-widest opacity-40">
                      #{index + 1}
                    </span>
                    {isActive ? (
                      <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    ) : isLocked ? (
                      <Lock className="w-3 h-3 text-muted-foreground/60" />
                    ) : (
                      <CheckCircle2 className="w-3 h-3 text-primary/60" />
                    )}
                  </div>
                  
                  <div className="flex flex-wrap gap-1.5 mt-0.5">
                    {isLocked ? (
                      <div className="flex gap-1">
                        {Array.from({ length: level.letters.length }).map((_, i) => (
                          <div key={i} className="w-4 h-4 rounded-md bg-muted/20 border border-muted/10" />
                        ))}
                      </div>
                    ) : (
                      sortedLetters.map((char, i) => (
                        <div 
                          key={i} 
                          className="w-6 h-6 rounded-lg bg-white/40 border border-white/60 flex items-center justify-center text-[10px] font-black text-foreground/80 shadow-sm group-hover:text-primary transition-colors"
                        >
                          {char}
                        </div>
                      ))
                    )}
                  </div>

                  {!isLocked && (
                    <div className="w-full flex items-center justify-between mt-auto pt-2 opacity-30">
                      <div className="flex items-center gap-1">
                        <Hash className="w-2.5 h-2.5" />
                        <span className="text-[8px] font-bold uppercase">
                          {level.letters.length} {lang === 'ru' ? 'БУКВ' : 'LETTERS'}
                        </span>
                      </div>
                      <span className="text-[8px] font-bold uppercase">
                        {lang === 'ru' ? '1 СЛОВО' : '1 WORD'}
                      </span>
                    </div>
                  )}

                  {isActive && (
                    <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
                  )}
                </Button>
              );
            })}
          </div>
        </ScrollArea>
        
        <div className="p-4 bg-white/20 border-t border-white/20 flex justify-center backdrop-blur-md">
           <p className="text-[9px] font-black text-muted-foreground/50 uppercase tracking-[0.2em]">
             {t('level_select_hint', lang)}
           </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
