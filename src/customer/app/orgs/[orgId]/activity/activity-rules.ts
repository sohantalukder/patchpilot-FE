/** An audit action key in words: "support.approve" → "Support approve", "member.role_change" → "Member role change". */
export function actionLabel(action: string): string {
  const words = action.replaceAll(/[._]/g, " ").trim();
  return words ? words[0]!.toUpperCase() + words.slice(1) : action;
}
