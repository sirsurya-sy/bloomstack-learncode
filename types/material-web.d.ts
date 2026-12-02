import type * as React from "react";

type CustomElementProps<T = HTMLElement> = React.DetailedHTMLProps<
  React.HTMLAttributes<T>,
  T
>;

interface MdButtonBaseProps extends CustomElementProps {
  disabled?: boolean;
  href?: string;
  target?: string;
  type?: "button" | "submit" | "reset";
  "trailing-icon"?: boolean;
  "has-icon"?: boolean;
}

interface MdIconButtonProps extends CustomElementProps {
  disabled?: boolean;
  href?: string;
  target?: string;
  toggle?: boolean;
  selected?: boolean;
  type?: "button" | "submit" | "reset";
}

interface MdTextFieldProps extends CustomElementProps {
  label?: string;
  value?: string;
  type?: "text" | "search" | "email" | "password" | "url" | "number" | "textarea";
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  errorText?: string;
  supportingText?: string;
  name?: string;
  rows?: number;
}

interface MdSelectProps extends CustomElementProps {
  label?: string;
  value?: string;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  errorText?: string;
  supportingText?: string;
  name?: string;
}

interface MdSelectOptionProps extends CustomElementProps {
  value?: string;
  selected?: boolean;
  disabled?: boolean;
}

interface MdSwitchOrCheckboxProps extends CustomElementProps {
  selected?: boolean;
  checked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  value?: string;
}

interface MdChipProps extends CustomElementProps {
  label?: string;
  selected?: boolean;
  elevated?: boolean;
  disabled?: boolean;
  href?: string;
}

interface MdListItemProps extends CustomElementProps {
  type?: "text" | "button" | "link";
  href?: string;
  target?: string;
  disabled?: boolean;
}

interface MdDialogProps extends CustomElementProps {
  open?: boolean;
  quick?: boolean;
  type?: "alert";
  "no-focus-trap"?: boolean;
}

interface MdProgressProps extends CustomElementProps {
  value?: number;
  max?: number;
  indeterminate?: boolean;
  buffer?: number;
}

interface MdTabsProps extends CustomElementProps {
  activeTabIndex?: number;
  "auto-activate"?: boolean;
}

interface MdTabProps extends CustomElementProps {
  active?: boolean;
  "has-icon"?: boolean;
  "icon-only"?: boolean;
  "inline-icon"?: boolean;
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "md-filled-button": MdButtonBaseProps;
      "md-filled-tonal-button": MdButtonBaseProps;
      "md-outlined-button": MdButtonBaseProps;
      "md-text-button": MdButtonBaseProps;
      "md-elevated-button": MdButtonBaseProps;
      "md-icon-button": MdIconButtonProps;
      "md-filled-tonal-icon-button": MdIconButtonProps;
      "md-outlined-icon-button": MdIconButtonProps;
      "md-fab": CustomElementProps & {
        variant?: "surface" | "primary" | "secondary" | "tertiary";
        size?: "small" | "medium" | "large";
        label?: string;
      };
      "md-icon": CustomElementProps;
      "md-elevated-card": CustomElementProps;
      "md-filled-card": CustomElementProps;
      "md-outlined-card": CustomElementProps;
      "md-chip-set": CustomElementProps;
      "md-filter-chip": MdChipProps;
      "md-assist-chip": MdChipProps;
      "md-suggestion-chip": MdChipProps;
      "md-outlined-text-field": MdTextFieldProps;
      "md-filled-text-field": MdTextFieldProps;
      "md-outlined-select": MdSelectProps;
      "md-select-option": MdSelectOptionProps;
      "md-switch": MdSwitchOrCheckboxProps;
      "md-checkbox": MdSwitchOrCheckboxProps;
      "md-list": CustomElementProps;
      "md-list-item": MdListItemProps;
      "md-menu": CustomElementProps & { anchor?: string; open?: boolean };
      "md-menu-item": CustomElementProps & { disabled?: boolean };
      "md-dialog": MdDialogProps;
      "md-divider": CustomElementProps & { inset?: boolean };
      "md-linear-progress": MdProgressProps;
      "md-circular-progress": MdProgressProps;
      "md-tabs": MdTabsProps;
      "md-primary-tab": MdTabProps;
      "md-secondary-tab": MdTabProps;
      "md-ripple": CustomElementProps & { disabled?: boolean };
      "md-elevation": CustomElementProps;
      "md-focus-ring": CustomElementProps & { for?: string };
    }
  }
}

export {};
