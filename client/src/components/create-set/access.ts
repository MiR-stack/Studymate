export type Visibility = "everyone" | "password" | "me";
export type Editability = "password" | "me";

export type AccessSettings = {
  visibleTo: Visibility;
  editableBy: Editability;
};

export const defaultAccess: AccessSettings = { visibleTo: "everyone", editableBy: "me" };

export const visibilityOptions: { value: Visibility | "classes"; label: string; disabled?: boolean }[] = [
  { value: "everyone", label: "Everyone" },
  { value: "classes", label: "Certain classes", disabled: true },
  { value: "password", label: "People with a password" },
  { value: "me", label: "Just me" },
];

export const editabilityOptions: { value: Editability; label: string }[] = [
  { value: "password", label: "People with a password" },
  { value: "me", label: "Just me" },
];

export const visibilityHint: Record<Visibility, string> = {
  everyone: "All Quizlet users can use this set",
  password: "Only people with the password can use this set",
  me: "Only you can view this set",
};

export const editabilityHint: Record<Editability, string> = {
  password: "Only people with the password can edit this set",
  me: "Only you can edit this set",
};

export const accessPillLabel: Record<Visibility, string> = {
  everyone: "Public",
  password: "Password protected",
  me: "Private",
};
