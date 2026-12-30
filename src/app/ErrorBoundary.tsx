import React, {Component, ErrorInfo, ReactNode} from 'react';
import {MessageScreen} from '../components/MessageScreen';

type Props = {children: ReactNode};
type State = {hasError: boolean};

export class ErrorBoundary extends Component<Props, State> {
  state: State = {hasError: false};

  static getDerivedStateFromError(): State {
    return {hasError: true};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Screen failed to render', error, info.componentStack);
  }

  render() {
    return this.state.hasError ? (
      <MessageScreen
        message="Something went wrong."
        actionLabel="Try again"
        onAction={() => this.setState({hasError: false})}
      />
    ) : (
      this.props.children
    );
  }
}
