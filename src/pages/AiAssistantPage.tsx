import React from 'react';
import { AiAssistantPanel } from '../components/AiAssistantPanel';
import { AssistantChatItem } from '../types/editor';

interface AiAssistantPageProps {
  messages: AssistantChatItem[];
  isProcessing: boolean;
  onSendCommand: (command: string) => void;
}

export const AiAssistantPage: React.FC<AiAssistantPageProps> = (props) => {
  return <AiAssistantPanel {...props} />;
};

export default AiAssistantPage;
