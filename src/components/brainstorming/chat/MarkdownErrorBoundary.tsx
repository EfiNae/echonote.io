import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

interface MarkdownErrorBoundaryProps {
  children: ReactNode;
  fallbackText?: string;
}

interface MarkdownErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * Error boundary for ReactMarkdown parsing errors
 *
 * Catches errors that occur during markdown rendering and displays
 * a fallback UI with the raw text content instead of crashing the app.
 *
 * Common markdown errors:
 * - Unclosed code blocks (```)
 * - Malformed HTML tags
 * - Invalid link syntax
 * - Unclosed emphasis markers (**, *, _, etc.)
 * - Deep nesting causing stack overflow
 */
class MarkdownErrorBoundary extends Component<
  MarkdownErrorBoundaryProps,
  MarkdownErrorBoundaryState
> {
  constructor(props: MarkdownErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<MarkdownErrorBoundaryState> {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log the error for debugging
    console.error('[MarkdownErrorBoundary] Markdown parsing error:', error);
    console.error('[MarkdownErrorBoundary] Error info:', errorInfo);

    this.setState({
      errorInfo,
    });
  }

  componentDidUpdate(prevProps: MarkdownErrorBoundaryProps): void {
    // Reset error state when children change (new content)
    if (prevProps.children !== this.props.children && this.state.hasError) {
      this.setState({
        hasError: false,
        error: null,
        errorInfo: null,
      });
    }
  }

  render(): ReactNode {
    if (this.state.hasError) {
      // Fallback UI: Display raw text with error notice
      return (
        <div className="markdown-error-fallback">
          {/* Error notice */}
          <div className="mb-3 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
              <div className="flex-grow">
                <p className="text-sm text-amber-900 dark:text-amber-100 font-medium">
                  Markdown rendering error
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                  Displaying raw text instead. This may be due to malformed markdown syntax.
                </p>
              </div>
            </div>
          </div>

          {/* Raw text content */}
          <div className="whitespace-pre-wrap font-mono text-sm text-foreground/90 p-3 rounded-lg bg-muted/50 border border-border">
            {this.props.fallbackText || 'Error rendering content'}
          </div>

          {/* Debug info (only in development) */}
          {process.env.NODE_ENV === 'development' && this.state.error && (
            <details className="mt-3 text-xs text-muted-foreground">
              <summary className="cursor-pointer hover:text-foreground transition-colors">
                Debug info
              </summary>
              <pre className="mt-2 p-2 rounded bg-muted overflow-auto">
                {this.state.error.toString()}
                {this.state.errorInfo?.componentStack}
              </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default MarkdownErrorBoundary;
