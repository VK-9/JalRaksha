import { OfficerLoginForm } from "@/components/OfficerLoginForm";

export const dynamic = "force-dynamic";

export default function OfficerLoginPage() {
  const demoPasscodeHint = process.env.OFFICER_PASSCODE?.trim();
  return <OfficerLoginForm demoPasscodeHint={demoPasscodeHint} />;
}
