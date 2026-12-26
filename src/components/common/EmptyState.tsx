import React from 'react';
import Button from './Button';

interface EmptyStateAction {
  label: string;
  onClick: () => void;
}

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: EmptyStateAction;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      {icon && (
        <div className="mb-4 flex items-center justify-center w-16 h-16 rounded-full bg-surface-dark text-text-muted">
          {icon}
        </div>
      )}

      <h3 className="text-lg font-semibold text-text-primary">{title}</h3>

      {description && (
        <p className="mt-2 text-sm text-text-secondary max-w-sm">{description}</p>
      )}

      {action && (
        <div className="mt-6">
          <Button variant="primary" onClick={action.onClick}>
            {action.label}
          </Button>
        </div>
      )}
    </div>
  );
};

export default EmptyState;
