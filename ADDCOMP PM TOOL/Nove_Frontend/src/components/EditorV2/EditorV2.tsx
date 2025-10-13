import React from 'react';
import { Editor as TinymceEditor } from '@tinymce/tinymce-react';

import juice from 'juice';
import { Box } from '@mui/material';
import { IEditorV2Props } from './EditorV2.types';

export const EditorV2: React.FC<IEditorV2Props> = ({ content, readonly, onChange }) => {
  const editorRef = React.useRef<any>(null);

  const processHtmlForEmail = (htmlContent: string) => {
    const inlinedHtml = juice(htmlContent);
    return inlinedHtml;
  };

  const saveWithCheckboxState = () => {
    if (!editorRef.current) return;

    const doc = editorRef.current.getDoc();
    const bodyHtml = editorRef.current.getContent({ format: 'html' });

    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = bodyHtml;

    tempDiv.querySelectorAll('input[type=checkbox]').forEach((cb, idx) => {
      const realCb = doc.querySelectorAll('input[type=checkbox]')[idx] as
        | HTMLInputElement
        | undefined;
      if (realCb?.checked) {
        cb.setAttribute('checked', 'checked');
      } else {
        cb.removeAttribute('checked');
      }
    });

    const processedContent = processHtmlForEmail(tempDiv.innerHTML);
    onChange(processedContent);
  };

  const handleEditorChange = () => {
    saveWithCheckboxState();
  };

  return (
    <Box
      sx={{
        // border: "1px solid",
        borderColor: 'divider',
        borderRadius: 2,
        overflow: 'hidden',
      }}
    >
      <TinymceEditor
        tinymceScriptSrc="https://cdnjs.cloudflare.com/ajax/libs/tinymce/6.8.4/tinymce.min.js"
        licenseKey="gpl"
        onInit={(_evt, editor) => {
          editorRef.current = editor;

          // Listen for checkbox clicks to update HTML instantly
          editor.getDoc().addEventListener('change', (e: any) => {
            if ((e.target as HTMLInputElement)?.type === 'checkbox') {
              saveWithCheckboxState();
            }
          });
        }}
        readonly={readonly}
        value={content}
        init={{
          height: 300,
          menubar: false,
          branding: false,
          statusbar: false,
          plugins: 'lists link image code',
          toolbar:
            'undo redo | formatselect | bold italic backcolor | alignleft aligncenter alignright alignjustify | insertcheckbox bullist numlist outdent indent | removeformat | code | forecolor | image | link anchor',

          setup: (editor: any) => {
            // Button to insert custom checkbox
            editor.ui.registry.addButton('insertcheckbox', {
              text: '☑ Checkbox',
              tooltip: 'Insert Checkbox',
              onAction: () => {
                editor.insertContent(
                  `<p><input type="checkbox" class="mui-like-checkbox" />&nbsp;</p>`
                );
              },
            });

            // On Enter key, add new checkbox if previous line was a checkbox
            editor.on('keydown', (e: any) => {
              if (e.key === 'Enter') {
                const node = editor.selection.getNode();
                const parentHtml = node?.outerHTML || '';

                if (parentHtml.includes('mui-like-checkbox')) {
                  e.preventDefault();
                  editor.insertContent(
                    `<p><input type="checkbox" class="mui-like-checkbox" />&nbsp;</p>`
                  );
                }
              }
            });
          },

          body_class: 'custom-editor-body',
          content_style: `
            body {
              font-family: Helvetica, Arial, sans-serif;
              font-size: 14px;
            }

            input.mui-like-checkbox {
              width: 18px;
              height: 18px;
              border: 2px solid #1cd219ff;
              border-radius: 4px;
              accent-color: #1cd219ff;
              cursor: pointer;
              vertical-align: middle;
            }

            p {
              margin: 0 0 8px 0;
            }
          `,

          forced_root_block: 'p',
          link_context_toolbar: true,
          newline_behavior: 'linebreak',
          remove_trailing_brs: true,
          force_br_newlines: true,
          force_p_newlines: false,
        }}
        onEditorChange={handleEditorChange}
      />
    </Box>
  );
};
