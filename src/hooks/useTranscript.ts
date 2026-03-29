import { useAppStore } from "../stores/appStore";

export function useTranscript() {
  const {
    liveTranscript,
    partialText,
    setLiveTranscript,
    setPartialText
  } = useAppStore();

  // Listeners moved to App.tsx to ensure singleton instance
  // This hook is now a pure store accessor


  const clearTranscript = () => {
    setLiveTranscript("");
    setPartialText("");
  };

  return {
    liveTranscript,
    partialText,
    clearTranscript,
  };
}
