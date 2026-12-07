import { pendingDocument } from '../model/pending';
import { LegalPage } from './LegalPage';

export function TermsPage() {
  return <LegalPage doc={pendingDocument('Termos de uso')} />;
}
