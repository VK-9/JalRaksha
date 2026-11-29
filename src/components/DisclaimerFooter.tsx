import { CONFIG } from "@/lib/config";

interface DisclaimerFooterProps {
  text?: string;
}

export function DisclaimerFooter({ text }: DisclaimerFooterProps) {
  return (
    <footer className="shrink-0 border-t-[1.5px] border-ink bg-cream px-3 py-2 text-center">
      <p className="font-mono text-xs font-medium leading-tight text-ink">
        {text ?? CONFIG.DISCLAIMER_TEXT}
      </p>
    </footer>
  );
}
