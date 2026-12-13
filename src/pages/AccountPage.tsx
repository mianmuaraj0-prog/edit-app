import React from 'react';
import { AccountModal } from '../components/AccountModal';
import { AuthModal } from '../components/AuthModal';
import {
  ExportHistoryItem,
  SavedProjectSnapshot,
  SavedReelTemplate,
  TikTokMediaItem,
  UserProfile,
  UserSettings
} from '../types/editor';

interface AccountPageProps {
  user: UserProfile | null;
  projects: SavedProjectSnapshot[];
  templates: SavedReelTemplate[];
  exportsHistory: ExportHistoryItem[];
  settings: UserSettings;
  onAuthenticated: (user: UserProfile, msg: string) => void;
  onUserUpdated: (user: UserProfile) => void;
  onSignOut: () => void;
  onSaveCurrentProject: (name: string) => void;
  onLoadProject: (project: SavedProjectSnapshot) => void;
  onDeleteProject: (id: string) => void;
  onApplyTemplate: (tpl: SavedReelTemplate) => void;
  onSaveSettings: (settings: UserSettings) => void;
  onImportTikTokCover: (item: TikTokMediaItem) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  user,
  projects,
  templates,
  exportsHistory,
  settings,
  onAuthenticated,
  onUserUpdated,
  onSignOut,
  onSaveCurrentProject,
  onLoadProject,
  onDeleteProject,
  onApplyTemplate,
  onSaveSettings,
  onImportTikTokCover
}) => {
  if (!user) {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', width: '100%' }}>
        <AuthModal inlineMode onAuthenticated={onAuthenticated} />
      </div>
    );
  }

  return (
    <AccountModal
      inlineMode
      user={user}
      projects={projects}
      templates={templates}
      exportsHistory={exportsHistory}
      settings={settings}
      onUserUpdated={onUserUpdated}
      onSignOut={onSignOut}
      onSaveCurrentProject={onSaveCurrentProject}
      onLoadProject={onLoadProject}
      onDeleteProject={onDeleteProject}
      onApplyTemplate={onApplyTemplate}
      onSaveSettings={onSaveSettings}
      onImportTikTokCover={onImportTikTokCover}
    />
  );
};

export default AccountPage;
