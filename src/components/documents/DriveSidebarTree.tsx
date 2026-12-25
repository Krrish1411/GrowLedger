import React from 'react';
import { Folder, FolderOpen, ChevronRight, ChevronDown } from 'lucide-react';
import type { DocumentFolder } from '../../types';
import { cn } from '../../utils/cn';

export interface DriveSidebarTreeProps {
  folders: DocumentFolder[];
  activeFolderId: string | null;
  onSelectFolder: (folderId: string | null) => void;
  expandedFolderIds?: Set<string>;
  onToggleExpand?: (folderId: string) => void;
  depth?: number;
}

export const DriveSidebarTree: React.FC<DriveSidebarTreeProps> = ({
  folders,
  activeFolderId,
  onSelectFolder,
  expandedFolderIds,
  onToggleExpand,
  depth = 0,
}) => {
  if (folders.length === 0) return null;

  return (
    <div className={cn('space-y-0.5', depth > 0 && 'ml-3 pl-2 border-l border-line')}>
      {folders.map((folder) => {
        const isActive = activeFolderId === folder.id;
        const isExpanded = expandedFolderIds?.has(folder.id) ?? false;

        return (
          <div key={folder.id} className="flex items-center gap-1">
            {onToggleExpand && (
              <button
                type="button"
                onClick={() => onToggleExpand(folder.id)}
                className="p-0.5 rounded text-muted hover:text-ink cursor-pointer"
                aria-label={isExpanded ? 'Collapse folder' : 'Expand folder'}
              >
                {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectFolder(folder.id)}
              className={cn(
                'flex-1 flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer truncate',
                isActive ? 'bg-pine-soft text-pine-text font-semibold' : 'text-muted hover:text-ink hover:bg-moss'
              )}
            >
              {isActive ? (
                <FolderOpen className="w-3.5 h-3.5 shrink-0 text-pine" />
              ) : (
                <Folder className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{folder.name}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
