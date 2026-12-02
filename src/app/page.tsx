
"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { WordConnect } from '@/components/game/WordConnect';
import { AIAdvisor } from '@/components/game/AIAdvisor';
import { LevelWordsDialog } from '@/components/game/LevelWordsDialog';
import { StatsDialog } from '@/components/game/StatsDialog';
import { LevelList } from '@/components/game/LevelList';
import { ScoreParticles, ScoreParticlesHandle } from '@/components/game/ScoreParticles';
import { Trophy, RefreshCcw, Gamepad2, Languages, Sun, Moon, BarChart3, SkipForward, Settings, Award, LayoutGrid, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/toaster';
import { toast } from '@/hooks/use-toast';
import { 
  initYandexSDK, 
  syncHighScoreToYandex, 
  getEnvironmentLanguage, 
  signalGameReady,
  reportScoreToLeaderboard,
  updatePlayerStats,
  fetchPlayerStats,
  PlayerStats
} from '@/lib/platforms-sdk';
import { t } from '@/lib/translations';
import { LEVELS, WordLevel } from '@/lib/levels';
import { cn, shuffleArray } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

export default function WordConnectPage() {
  const [score, setScore] = useState(0);
  const [displayScore, setDisplayScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [levelIndex, setLevelIndex] = useState(0);
  const [maxLevelReached, setMaxLevelReached] = useState(0);
  const [activeLevels, setActiveLevels] = useState<WordLevel[]>([]);
  const [lang, setLang] = useState('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [playerStats, setPlayerStats] = useState<PlayerStats | null>(null);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isLevelListOpen, setIsLevelListOpen] = useState(false);
  const [isScoreImpact, setIsScoreImpact] = useState(false);
  const [activeHint, setActiveHint] = useState<string | null>(null);
  const [solvedLevelKeys, setSolvedLevelKeys] = useState<string[]>([]);
  const [gameState, setGameState] = useState<{letters: string[], foundWords: string[], allValidWords: string[], targetWords: string[]}>({
    letters: [],
    foundWords: [],
    allValidWords: [],
    targetWords: []
  });

  const scoreBadgeRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<ScoreParticlesHandle>(null);

  const currentLevel = activeLevels.length > 0 ? activeLevels[levelIndex % activeLevels.length] : null;

  // Helper to generate a unique key for a level
  const getLevelKey = (level: WordLevel) => `${level.lang}-${[...level.letters].sort().join('')}`;

  useEffect(() => {
    if (displayScore === score) return;
    
    const diff = score - displayScore;
    const stepSize = Math.max(1, Math.floor(Math.abs(diff) / 10));
    
    const timeout = setTimeout(() => {
      setDisplayScore(prev => {
        if (diff > 0) return Math.min(prev + stepSize, score);
        return Math.max(prev - stepSize, score);
      });
    }, 200);

    return () => clearTimeout(timeout);
  }, [score, displayScore]);

  // Shuffling logic separated to ensure it only happens when intended
  const prepareLevels = useCallback((targetLang: string, solvedKeys: string[]) => {
    const filtered = LEVELS.filter(lvl => lvl.lang === targetLang);
    const unsolved = filtered.filter(lvl => !solvedKeys.includes(getLevelKey(lvl)));
    const finalPool = unsolved.length > 0 ? unsolved : filtered;
    
    setActiveLevels(shuffleArray(finalPool));
    setLevelIndex(0);
    setMaxLevelReached(0);
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('lexi_level_index', '0');
      localStorage.setItem('lexi_max_level', '0');
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const savedScore = typeof window !== 'undefined' ? localStorage.getItem('lexi_high_score') : null;
        if (savedScore) setHighScore(parseInt(savedScore));

        const savedTheme = typeof window !== 'undefined' ? localStorage.getItem('app_theme') : 'light';
        setTheme((savedTheme === 'dark' ? 'dark' : 'light') as 'light' | 'dark');

        const savedSolved = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('lexi_solved_levels') || '[]') : [];
        setSolvedLevelKeys(savedSolved);

        await initYandexSDK();
        const envLang = getEnvironmentLanguage();
        setLang(envLang);
        
        // Initial shuffle on mount
        const filtered = LEVELS.filter(lvl => lvl.lang === envLang);
        const unsolved = filtered.filter(lvl => !savedSolved.includes(getLevelKey(lvl)));
        const finalPool = unsolved.length > 0 ? unsolved : filtered;
        setActiveLevels(shuffleArray(finalPool));

        await updatePlayerStats({ totalSessions: 1 });
        const stats = await fetchPlayerStats();
        if (stats) setPlayerStats(stats);
      } catch (error) {
        console.error("Initialization error:", error);
      } finally {
        signalGameReady();
      }
    };
    init();
  }, []);

  // Handle language change shuffling
  useEffect(() => {
    const savedSolved = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('lexi_solved_levels') || '[]') : solvedLevelKeys;
    prepareLevels(lang, savedSolved);
  }, [lang, prepareLevels]);

  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    if (typeof window !== 'undefined') localStorage.setItem('app_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      syncHighScoreToYandex(score);
      reportScoreToLeaderboard(score);
    }
  }, [score, highScore]);

  useEffect(() => {
    if (currentLevel && gameState.targetWords.length > 0) {
      const remaining = gameState.targetWords.filter(w => !gameState.foundWords.includes(w));
      if (remaining.length > 0) {
        const nextTarget = remaining[0];
        const hint = currentLevel.hints[nextTarget];
        setActiveHint(hint || null);
      } else {
        setActiveHint(null);
      }
    } else {
      setActiveHint(null);
    }
  }, [currentLevel, gameState.targetWords, gameState.foundWords]);

  const handleReset = useCallback(() => {
    setScore(0);
    setDisplayScore(0);
    setSolvedLevelKeys([]);
    if (typeof window !== 'undefined') {
      localStorage.setItem('lexi_level_index', '0');
      localStorage.setItem('lexi_max_level', '0');
      localStorage.setItem('lexi_solved_levels', JSON.stringify([]));
    }
    prepareLevels(lang, []);
    toast({ title: t('reset', lang), description: "Progress cleared." });
  }, [lang, prepareLevels]);

  const handleNextLevel = useCallback(() => {
    const nextIdx = levelIndex + 1;
    
    if (nextIdx >= activeLevels.length) {
      toast({ 
        title: lang === 'ru' ? 'Все уровни пройдены!' : 'All levels solved!', 
        description: lang === 'ru' ? 'Начинаем заново со случайных слов.' : 'Starting fresh with random words.'
      });
      prepareLevels(lang, solvedLevelKeys);
    } else {
      setLevelIndex(nextIdx);
      if (typeof window !== 'undefined') {
        localStorage.setItem('lexi_level_index', nextIdx.toString());
      }
    }
  }, [levelIndex, activeLevels.length, lang, prepareLevels, solvedLevelKeys]);

  const handleSelectLevel = useCallback((index: number) => {
    setLevelIndex(index);
    if (typeof window !== 'undefined') {
      localStorage.setItem('lexi_level_index', index.toString());
    }
  }, []);

  const handleLevelComplete = useCallback(() => {
    if (particlesRef.current) {
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      for(let i = 0; i < 12; i++) {
        setTimeout(() => {
          particlesRef.current?.emit(
            centerX + (Math.random() - 0.5) * 400, 
            centerY + (Math.random() - 0.5) * 400, 
            centerX, 
            -200
          );
        }, i * 150);
      }
    }

    if (currentLevel) {
      const key = getLevelKey(currentLevel);
      const newSolved = [...solvedLevelKeys, key];
      setSolvedLevelKeys(newSolved);
      if (typeof window !== 'undefined') {
        localStorage.setItem('lexi_solved_levels', JSON.stringify(newSolved));
      }
    }

    if (levelIndex === maxLevelReached) {
      const newMax = maxLevelReached + 1;
      setMaxLevelReached(newMax);
      if (typeof window !== 'undefined') {
        localStorage.setItem('lexi_max_level', newMax.toString());
      }
    }

    setTimeout(() => {
      handleNextLevel();
    }, 2500);

    reportScoreToLeaderboard(score);
    updatePlayerStats({ levelsCleared: 1 });
    fetchPlayerStats().then(s => s && setPlayerStats(s));
  }, [score, levelIndex, maxLevelReached, handleNextLevel, currentLevel, solvedLevelKeys]);

  const handleScoreUpdate = useCallback((newScore: number, wordLength: number, pos: { x: number, y: number }) => {
    if (particlesRef.current && scoreBadgeRef.current) {
      const targetRect = scoreBadgeRef.current.getBoundingClientRect();
      const targetX = targetRect.left + targetRect.width / 2;
      const targetY = targetRect.top + targetRect.height / 2;
      particlesRef.current.emit(pos.x, pos.y, targetX, targetY);

      setTimeout(() => {
        setIsScoreImpact(true);
        setTimeout(() => setIsScoreImpact(false), 400);
      }, 300);
    }
    setScore(prev => prev + newScore);
    updatePlayerStats({ totalWordsFound: 1, longestWord: wordLength });
  }, []);

  const handleHintToggle = useCallback((hint: string | null) => {
    setActiveHint(hint);
    if (hint) {
      updatePlayerStats({ hintsUsed: 1 });
    }
  }, []);

  const handleStateUpdate = useCallback((letters: string[], foundWords: string[], allValidWords: string[], targetWords: string[]) => {
    setGameState({ letters, foundWords, allValidWords, targetWords });
  }, []);

  const toggleLang = () => setLang(prev => prev === 'en' ? 'ru' : 'en');
  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  return (
    <div className="h-screen w-full text-foreground overflow-hidden flex flex-col select-none relative">
      <ScoreParticles ref={particlesRef} />

      <div className="max-w-3xl landscape:max-w-6xl w-full mx-auto px-4 flex flex-col h-full overflow-hidden relative z-10">
        <header className="flex flex-row justify-between items-center h-20 shrink-0 z-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 sunny-gradient rounded-2xl flex items-center justify-center shadow-2xl transform -rotate-6 border-2 border-white/80 active:scale-95 transition-transform cursor-pointer">
              <Gamepad2 className="w-6 h-6 text-white" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-2xl font-black italic tracking-tighter text-primary drop-shadow-md hidden xs:block">LEXI.AI</span>
            </div>
          </div>

          <div className="flex gap-2.5 items-center">
            <div className="hidden sm:flex items-center gap-2 glass px-4 py-2 rounded-2xl border-white/60">
               <Award className="w-4 h-4 text-primary" />
               <span className="text-xs font-black tracking-tight uppercase opacity-60">
                 {t('level_label', lang)} {levelIndex + 1}
               </span>
            </div>

            <div 
              ref={scoreBadgeRef}
              className={cn(
                "flex items-center gap-2.5 glass px-5 py-2 rounded-2xl border-white/60 transition-all duration-500",
                isScoreImpact && "animate-score-pulse border-primary shadow-[0_0_30px_rgba(245,158,11,0.4)]"
              )}
            >
               <Trophy className="w-5 h-5 text-primary animate-bounce" />
               <span className="text-base sm:text-xl font-black tracking-tighter min-w-[4ch] text-center">
                 {displayScore.toLocaleString()}
               </span>
            </div>
            
            <div className="flex gap-1.5">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setIsLevelListOpen(true)} 
                className="rounded-2xl w-10 h-10 glass border-white/60 hover:bg-white/50"
              >
                <LayoutGrid className="w-5 h-5 text-primary" />
              </Button>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="rounded-2xl w-10 h-10 glass border-white/60 hover:bg-white/50"
                  >
                    <Settings className="w-5 h-5 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="glass border-white/60 min-w-[200px] rounded-[2rem] p-2 shadow-2xl">
                  <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-widest opacity-40 px-4 py-2">{t('settings', lang)}</DropdownMenuLabel>
                  <DropdownMenuItem onClick={toggleTheme} className="flex justify-between items-center py-3 px-4 rounded-2xl cursor-pointer hover:bg-white/30">
                    <span className="text-sm font-bold">{theme === 'light' ? t('theme_dark', lang) : t('theme_light', lang)}</span>
                    {theme === 'light' ? <Moon className="w-5 h-5 text-primary" /> : <Sun className="w-5 h-5 text-primary" />}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={toggleLang} className="flex justify-between items-center py-3 px-4 rounded-2xl cursor-pointer hover:bg-white/30">
                    <span className="text-sm font-bold">{lang === 'en' ? 'Русский' : 'English'}</span>
                    <Languages className="w-5 h-5 text-primary" />
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setIsStatsOpen(true)} className="flex justify-between items-center py-3 px-4 rounded-2xl cursor-pointer hover:bg-white/30">
                    <span className="text-sm font-bold">{t('my_stats', lang)}</span>
                    <BarChart3 className="w-5 h-5 text-primary" />
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10 my-2" />
                  <DropdownMenuItem onClick={handleReset} className="flex justify-between items-center py-3 px-4 rounded-2xl cursor-pointer text-destructive hover:bg-destructive/10">
                    <span className="text-sm font-bold">{t('reset_game', lang)}</span>
                    <RefreshCcw className="w-5 h-5" />
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button 
                variant="ghost" 
                size="icon" 
                disabled={levelIndex >= maxLevelReached}
                onClick={() => handleNextLevel()} 
                className="rounded-2xl w-10 h-10 glass border-white/60 hover:bg-white/50 hidden xs:flex"
              >
                <SkipForward className="w-5 h-5 text-muted-foreground" />
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 flex flex-col min-h-0 relative overflow-hidden mt-2">
          {currentLevel ? (
            <WordConnect 
              level={currentLevel}
              onScoreUpdate={handleScoreUpdate}
              onLevelComplete={handleLevelComplete}
              onStateUpdate={handleStateUpdate}
              lang={lang}
              activeHint={activeHint}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center flex-col gap-4">
               <CheckCircle className="w-16 h-16 text-primary animate-pulse" />
               <p className="text-sm font-black uppercase tracking-widest text-primary">
                 {lang === 'ru' ? 'Все уровни пройдены!' : 'All levels solved!'}
               </p>
               <Button onClick={handleReset} variant="outline" className="rounded-full glass px-8">
                 {t('reset_game', lang)}
               </Button>
            </div>
          )}
        </main>

        {currentLevel && (
          <div className="h-24 shrink-0 flex items-center justify-between px-6 relative z-[100]">
            <LevelWordsDialog 
              validWords={currentLevel.validWords}
              lang={lang}
            />
            <AIAdvisor 
              onSuggestionReceived={handleHintToggle}
              gameState={gameState}
              lang={lang}
              level={currentLevel}
              activeHint={activeHint}
            />
          </div>
        )}
      </div>

      <StatsDialog isOpen={isStatsOpen} onOpenChange={setIsStatsOpen} stats={playerStats} lang={lang} />
      <LevelList
        isOpen={isLevelListOpen}
        onOpenChange={setIsLevelListOpen}
        levels={activeLevels}
        currentIndex={levelIndex}
        maxLevelReached={maxLevelReached}
        onSelectLevel={handleSelectLevel}
        lang={lang}
      />
      <Toaster />
    </div>
  );
}
