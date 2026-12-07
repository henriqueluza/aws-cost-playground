import { pendingDocument } from '../model/pending';
import { LegalPage } from './LegalPage';

export function PrivacyPage() {
  return <LegalPage doc={pendingDocument('Política de privacidade')} />;
}
