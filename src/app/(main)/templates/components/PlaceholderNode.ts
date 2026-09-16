import { mergeAttributes, Node } from '@tiptap/core'

export interface PlaceholderOptions {
  HTMLAttributes: Record<string, any>
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    placeholder: {
      insertPlaceholder: (id: string, label: string) => ReturnType
    }
  }
}

export const PlaceholderNode = Node.create<PlaceholderOptions>({
  name: 'placeholder',
  group: 'inline',
  inline: true,
  selectable: true,
  atom: true,

  addOptions() {
    return {
      HTMLAttributes: {
        class: 'inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200 mx-1 cursor-default select-none',
      },
    }
  },

  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: element => element.getAttribute('data-variable'),
        renderHTML: attributes => {
          if (!attributes.id) return {}
          return { 'data-variable': attributes.id }
        },
      },
      label: {
        default: null,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-variable]',
      },
    ]
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
      `{${node.attrs.label || node.attrs.id}}`,
    ]
  },

  addCommands() {
    return {
      insertPlaceholder: (id, label) => ({ commands }) => {
        return commands.insertContent({
          type: this.name,
          attrs: { id, label },
        })
      },
    }
  },
})
