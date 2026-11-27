import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText, COLORS, FONTS, Icon, PressableRow, RADIUS, SPACING, useT } from '../../ui';

export interface ConversationRowMenuProps {
  currentTitle: string;
  onRename: (title: string) => void;
  onDelete: () => void;
}

export function ConversationRowMenu({ currentTitle, onRename, onDelete }: ConversationRowMenuProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(currentTitle);

  if (renaming) {
    return (
      <TextInput
        style={styles.input}
        value={draft}
        onChangeText={setDraft}
        autoFocus
        onSubmitEditing={() => {
          onRename(draft);
          setRenaming(false);
        }}
        onBlur={() => setRenaming(false)}
      />
    );
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.moreOptions}
        hitSlop={8}
        onPress={() => setOpen(o => !o)}
        style={styles.trigger}
      >
        <Icon name="moreHorizontal" size={18} color={COLORS.textSecondary} />
      </Pressable>
      {open ? (
        <View style={styles.menu}>
          <PressableRow
            onPress={() => {
              setOpen(false);
              setDraft(currentTitle);
              setRenaming(true);
            }}
          >
            <AppText variant="secondarySemi" color="#154d2e">
              {t.rename}
            </AppText>
          </PressableRow>
          <PressableRow
            onPress={() => {
              setOpen(false);
              onDelete();
            }}
          >
            <AppText variant="secondarySemi" color={COLORS.error}>
              {t.chatMoveToTrash}
            </AppText>
          </PressableRow>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menu: {
    position: 'absolute',
    right: 0,
    top: 44,
    minWidth: 160,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.16)',
    paddingVertical: SPACING.xs,
    zIndex: 10,
    shadowColor: '#0f2316',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#154d2e',
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    color: COLORS.text,
    fontFamily: FONTS.regular,
    minWidth: 140,
    minHeight: 48,
    backgroundColor: '#ffffff',
  },
});
