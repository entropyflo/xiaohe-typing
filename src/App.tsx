import { useCallback, useEffect, useRef, useState } from 'react';
import { BUILTIN_ARTICLES, DRILL_GROUPS } from '@/data/builtinCorpus';
import { buildAdaptiveWeaknessTokens } from '@/core/adaptive';
import {
  buildArticleTokens,
  buildCustomTextTokens,
  buildDrillTokens,
  buildWordsTokens,
} from '@/core/corpus';
import { soundEngine } from '@/core/sound';
import {
  addCustomTextToData,
  createEmptyPersistedData,
  deleteCustomTextFromData,
  importDataFromJson,
  loadPersistedData,
  recordSessionToData,
  savePersistedData,
} from '@/core/storage';
import {
  buildSessionRecord,
  createTypingState,
  finishTypingSession,
  handleDirectKey,
  handleImeInputChange,
  type TypingState,
} from '@/core/typingEngine';
import { CustomTextModal } from '@/components/CustomTextModal';
import { Header, type ActiveView } from '@/components/Header';
import { KeymapReferenceModal } from '@/components/KeymapReferenceModal';
import { PracticeToolbar } from '@/components/PracticeToolbar';
import { SessionSummary } from '@/components/SessionSummary';
import { StatsDashboard } from '@/components/StatsDashboard';
import { TypingStage } from '@/components/TypingStage';
import { VirtualKeyboard } from '@/components/VirtualKeyboard';
import type {
  PersistedData,
  PracticeStage,
  SessionRecord,
  SoundPreset,
  UserSettings,
} from '@/types';

const SOUND_ORDER: SoundPreset[] = ['thock', 'clicky', 'typewriter', 'off'];

export function App() {
  const [persisted, setPersisted] = useState<PersistedData>(() =>
    loadPersistedData()
  );
  const [activeView, setActiveView] = useState<ActiveView>('practice');
  const [stage, setStage] = useState<PracticeStage>('drill');
  const [drillGroupId, setDrillGroupId] = useState<string>(DRILL_GROUPS[0].id);
  const [articleId, setArticleId] = useState<string>(BUILTIN_ARTICLES[0].id);
  const [selectedCustomId, setSelectedCustomId] = useState<string | null>(
    () => loadPersistedData().customTexts[0]?.id ?? null
  );
  const [weaknessOverrideKeys, setWeaknessOverrideKeys] = useState<
    string[] | undefined
  >(undefined);

  const [sessionTitle, setSessionTitle] = useState<string>('');
  const [typingState, setTypingState] = useState<TypingState>(() => {
    const initial = buildDrillTokens(
      DRILL_GROUPS[0].id,
      loadPersistedData().settings.endCondition
    );
    return createTypingState(
      initial.tokens,
      loadPersistedData().settings.includePunctuation,
      loadPersistedData().settings.inputMode
    );
  });

  const [lastCompletedSession, setLastCompletedSession] =
    useState<SessionRecord | null>(null);
  const [keymapModalOpen, setKeymapModalOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [isPeeking, setIsPeeking] = useState(false);
  const [isIdleHint, setIsIdleHint] = useState(false);
  const [flashingErrorKey, setFlashingErrorKey] = useState<string | null>(null);

  const recordedFinishRef = useRef<number | null>(null);
  const settings = persisted.settings;

  // Apply theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  // Helper to update settings and persist
  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setPersisted((prev) => {
      const next: PersistedData = {
        ...prev,
        settings: { ...prev.settings, ...patch },
      };
      savePersistedData(next);
      return next;
    });
  }, []);

  // Build fresh tokens for current stage & settings
  const generatePracticeSession = useCallback(
    (opts?: {
      nextStage?: PracticeStage;
      nextDrillId?: string;
      nextArticleId?: string;
      nextCustomId?: string | null;
      nextWeakKeys?: string[] | undefined;
      nextSettings?: UserSettings;
      nextData?: PersistedData;
    }) => {
      const curStage = opts?.nextStage ?? stage;
      const curDrillId = opts?.nextDrillId ?? drillGroupId;
      const curArticleId = opts?.nextArticleId ?? articleId;
      const curCustomId =
        opts && 'nextCustomId' in opts ? opts.nextCustomId : selectedCustomId;
      const curWeakKeys =
        opts && 'nextWeakKeys' in opts
          ? opts.nextWeakKeys
          : weaknessOverrideKeys;
      const curData = opts?.nextData ?? persisted;
      const curSettings = opts?.nextSettings ?? curData.settings;

      let generated: { title: string; tokens: ReturnType<typeof buildWordsTokens>['tokens'] };

      if (curStage === 'drill') {
        generated = buildDrillTokens(curDrillId, curSettings.endCondition);
      } else if (curStage === 'words') {
        generated = buildWordsTokens(curSettings.endCondition);
      } else if (curStage === 'articles') {
        generated = buildArticleTokens(curArticleId, curSettings.endCondition);
      } else if (curStage === 'weakness') {
        generated = buildAdaptiveWeaknessTokens(
          curData.keyStats,
          curData.finalStats,
          curSettings.endCondition,
          curWeakKeys
        );
      } else {
        const item =
          curData.customTexts.find((c) => c.id === curCustomId) ??
          curData.customTexts[0];
        if (item) {
          generated = buildCustomTextTokens(item, curSettings.endCondition);
        } else {
          generated = buildWordsTokens(curSettings.endCondition);
        }
      }

      setSessionTitle(generated.title);
      setLastCompletedSession(null);
      recordedFinishRef.current = null;
      setTypingState(
        createTypingState(
          generated.tokens,
          curSettings.includePunctuation,
          curSettings.inputMode
        )
      );
    },
    [
      stage,
      drillGroupId,
      articleId,
      selectedCustomId,
      weaknessOverrideKeys,
      persisted,
    ]
  );

  // Initialize title on mount
  useEffect(() => {
    setSessionTitle(DRILL_GROUPS[0].name);
  }, []);

  // Flash error key briefly on VirtualKeyboard
  useEffect(() => {
    if (!typingState.lastErrorKey || typingState.lastErrorTick === 0) return;
    setFlashingErrorKey(typingState.lastErrorKey);
    const id = window.setTimeout(() => setFlashingErrorKey(null), 240);
    return () => window.clearTimeout(id);
  }, [typingState.lastErrorKey, typingState.lastErrorTick]);

  // Record finished session once
  useEffect(() => {
    if (typingState.status !== 'finished' || !typingState.endTimeMs) return;
    if (recordedFinishRef.current === typingState.endTimeMs) return;
    recordedFinishRef.current = typingState.endTimeMs;

    soundEngine.playComplete(settings.soundPreset, settings.soundVolume);

    const record = buildSessionRecord(typingState, {
      stage,
      title: sessionTitle || '双拼练习',
      inputMode: settings.inputMode,
    });

    setPersisted((prev) => {
      const updated = recordSessionToData(prev, record);
      setLastCompletedSession(updated.sessions[0] ?? record);
      return updated;
    });
  }, [typingState, stage, sessionTitle, settings.inputMode, settings.soundPreset, settings.soundVolume]);

  const handleDirectKeyInput = useCallback(
    (key: string) => {
      setTypingState((prev) => {
        const outcome = handleDirectKey(prev, key, Date.now(), {
          errorMode: settings.errorMode,
          includePunctuation: settings.includePunctuation,
        });
        if (outcome.feedback === 'correct') {
          soundEngine.playKey(settings.soundPreset, settings.soundVolume);
        } else if (outcome.feedback === 'error') {
          soundEngine.playError(settings.soundPreset, settings.soundVolume);
        }
        return outcome.state;
      });
    },
    [
      settings.errorMode,
      settings.includePunctuation,
      settings.soundPreset,
      settings.soundVolume,
    ]
  );

  const handleImeChange = useCallback(
    (val: string) => {
      setTypingState((prev) => {
        const next = handleImeInputChange(prev, val, Date.now());
        if (next.charsCompleted > prev.charsCompleted) {
          soundEngine.playKey(settings.soundPreset, settings.soundVolume);
        } else if (next.errorCount > prev.errorCount) {
          soundEngine.playError(settings.soundPreset, settings.soundVolume);
        }
        return next;
      });
    },
    [settings.soundPreset, settings.soundVolume]
  );

  const handleTimeUp = useCallback(() => {
    setTypingState((prev) => finishTypingSession(prev, Date.now()));
  }, []);

  const handleCycleSound = () => {
    const idx = SOUND_ORDER.indexOf(settings.soundPreset);
    const next = SOUND_ORDER[(idx + 1) % SOUND_ORDER.length];
    updateSettings({ soundPreset: next });
    if (next !== 'off') {
      soundEngine.playKey(next, settings.soundVolume);
    }
  };

  const handleChangeStage = (nextStage: PracticeStage) => {
    setStage(nextStage);
    setWeaknessOverrideKeys(undefined);
    if (nextStage === 'custom' && persisted.customTexts.length === 0) {
      setCustomModalOpen(true);
      return;
    }
    generatePracticeSession({ nextStage, nextWeakKeys: undefined });
  };

  const handleSaveCustomText = (title: string, content: string) => {
    const { data: updated, item } = addCustomTextToData(persisted, {
      title,
      content,
    });
    setPersisted(updated);
    setStage('custom');
    setSelectedCustomId(item.id);
    generatePracticeSession({
      nextStage: 'custom',
      nextCustomId: item.id,
      nextData: updated,
    });
  };

  const handleDeleteCustomText = (id: string) => {
    const updated = deleteCustomTextFromData(persisted, id);
    setPersisted(updated);
    const fallbackId = updated.customTexts[0]?.id ?? null;
    setSelectedCustomId(fallbackId);
    if (stage === 'custom') {
      generatePracticeSession({
        nextStage: 'custom',
        nextCustomId: fallbackId,
        nextData: updated,
      });
    }
  };

  const handlePracticeWeakKeys = (keys: string[]) => {
    setActiveView('practice');
    setStage('weakness');
    setWeaknessOverrideKeys(keys);
    generatePracticeSession({
      nextStage: 'weakness',
      nextWeakKeys: keys,
    });
  };

  const handleNextPractice = () => {
    if (stage === 'articles') {
      const idx = BUILTIN_ARTICLES.findIndex((a) => a.id === articleId);
      const nextArticle = BUILTIN_ARTICLES[(idx + 1) % BUILTIN_ARTICLES.length];
      setArticleId(nextArticle.id);
      generatePracticeSession({ nextArticleId: nextArticle.id });
    } else if (stage === 'drill') {
      const idx = DRILL_GROUPS.findIndex((g) => g.id === drillGroupId);
      const nextDrill = DRILL_GROUPS[(idx + 1) % DRILL_GROUPS.length];
      setDrillGroupId(nextDrill.id);
      generatePracticeSession({ nextDrillId: nextDrill.id });
    } else {
      generatePracticeSession();
    }
  };

  // Active next key for VirtualKeyboard highlight
  const currentToken = typingState.tokens[typingState.cursor];
  const activeKey =
    currentToken?.kind === 'hanzi' && currentToken.xiaohe
      ? typingState.keyStep === 0
        ? currentToken.xiaohe.key1
        : currentToken.xiaohe.key2
      : null;

  const showKeyboard = settings.hintLevel !== 'blind';
  const showNextKeyOnKeyboard =
    settings.hintLevel === 'full' ||
    (settings.hintLevel === 'smart' &&
      (typingState.currentCharHasError || isPeeking || isIdleHint));

  const isTypingActive =
    activeView === 'practice' && typingState.status === 'running';

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenKeymap={() => setKeymapModalOpen(true)}
        theme={settings.theme}
        onChangeTheme={(theme) => updateSettings({ theme })}
        soundPreset={settings.soundPreset}
        onCycleSound={handleCycleSound}
        isTypingActive={isTypingActive}
      />

      <main className="flex-1 flex flex-col justify-start pb-10">
        {activeView === 'practice' ? (
          <div className="flex flex-col gap-5 pt-2">
            <PracticeToolbar
              stage={stage}
              onChangeStage={handleChangeStage}
              drillGroupId={drillGroupId}
              onChangeDrillGroup={(id) => {
                setDrillGroupId(id);
                generatePracticeSession({ nextDrillId: id });
              }}
              articleId={articleId}
              onChangeArticle={(id) => {
                setArticleId(id);
                generatePracticeSession({ nextArticleId: id });
              }}
              customTexts={persisted.customTexts}
              selectedCustomId={selectedCustomId}
              onSelectCustomText={(id) => {
                setSelectedCustomId(id);
                generatePracticeSession({ nextCustomId: id });
              }}
              onDeleteCustomText={handleDeleteCustomText}
              onOpenCustomModal={() => setCustomModalOpen(true)}
              inputMode={settings.inputMode}
              onChangeInputMode={(inputMode) => {
                const nextSettings = { ...settings, inputMode };
                updateSettings({ inputMode });
                generatePracticeSession({ nextSettings });
              }}
              endCondition={settings.endCondition}
              onChangeEndCondition={(endCondition) => {
                const nextSettings = { ...settings, endCondition };
                updateSettings({ endCondition });
                generatePracticeSession({ nextSettings });
              }}
              hintLevel={settings.hintLevel}
              onChangeHintLevel={(hintLevel) => updateSettings({ hintLevel })}
              errorMode={settings.errorMode}
              onChangeErrorMode={(errorMode) => updateSettings({ errorMode })}
              includePunctuation={settings.includePunctuation}
              onChangeIncludePunctuation={(includePunctuation) => {
                const nextSettings = { ...settings, includePunctuation };
                updateSettings({ includePunctuation });
                generatePracticeSession({ nextSettings });
              }}
              isTypingActive={isTypingActive}
            />

            {typingState.status === 'finished' && lastCompletedSession ? (
              <SessionSummary
                session={lastCompletedSession}
                onRetry={() => generatePracticeSession()}
                onNext={handleNextPractice}
                onPracticeWeakKeys={handlePracticeWeakKeys}
              />
            ) : (
              <div className="flex flex-col gap-6 pt-2">
                <TypingStage
                  typingState={typingState}
                  title={sessionTitle}
                  inputMode={settings.inputMode}
                  hintLevel={settings.hintLevel}
                  endCondition={settings.endCondition}
                  includePunctuation={settings.includePunctuation}
                  onDirectKey={handleDirectKeyInput}
                  onImeChange={handleImeChange}
                  onRestart={() => generatePracticeSession()}
                  onTimeUp={handleTimeUp}
                  isModalOpen={keymapModalOpen || customModalOpen}
                  isPeeking={isPeeking}
                  onPeekingChange={setIsPeeking}
                  onIdleHintChange={setIsIdleHint}
                />

                {showKeyboard && (
                  <div className="px-6 pt-1">
                    <VirtualKeyboard
                      mode="practice"
                      activeKey={activeKey}
                      activeStep={typingState.keyStep}
                      errorKey={flashingErrorKey}
                      errorTick={typingState.lastErrorTick}
                      showNextKey={showNextKeyOnKeyboard}
                      showFingerZones={settings.showFingerZones}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <StatsDashboard
            data={persisted}
            onImportJson={(jsonText) => {
              const res = importDataFromJson(jsonText);
              if (res.ok) {
                setPersisted(res.data);
                return { ok: true };
              }
              return { ok: false, error: res.error };
            }}
            onClearHistory={() => {
              const reset = createEmptyPersistedData();
              reset.settings = persisted.settings;
              reset.customTexts = persisted.customTexts;
              savePersistedData(reset);
              setPersisted(reset);
            }}
            onPracticeWeakKeys={handlePracticeWeakKeys}
          />
        )}
      </main>

      <KeymapReferenceModal
        open={keymapModalOpen}
        onClose={() => setKeymapModalOpen(false)}
      />

      <CustomTextModal
        open={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        onSaveAndPractice={handleSaveCustomText}
      />
    </div>
  );
}

export default App;
