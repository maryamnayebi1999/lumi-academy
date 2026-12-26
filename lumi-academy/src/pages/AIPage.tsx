import { useState } from 'react';
import { AIConnector } from '../ai/AIConnector';
import { AIResults } from '../components/AIResults';
import { useI18n } from '../i18n';

export default function AIPage() {
  const { lang, t } = useI18n(); const [tab, setTab] = useState<'ai' | 'results'>('ai');
  return (
    <div>
      <h2 className="serif">LUMI AI — {lang === 'fa' ? 'همراه یادگیری شخصی تو' : 'Your Personal Learning Companion'}</h2>
      <div className="tabs"><button className={'chip' + (tab === 'ai' ? ' on' : '')} onClick={() => setTab('ai')}>{t('assistant')}</button><button className={'chip' + (tab === 'results' ? ' on' : '')} onClick={() => setTab('results')}>{t('savedResults')}</button></div>
      {tab === 'ai' ? <AIConnector onResults={() => setTab('results')} /> : <AIResults />}
    </div>
  );
}
