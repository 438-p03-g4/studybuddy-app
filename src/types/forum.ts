export type ForumMember = {
  id: number;
  displayName: string;
  owner: boolean;
};

export type ForumMessage = {
  id: number;
  content: string;
  authorId: number;
  authorName: string;
  createdAt: string;
};

export type StudyGroupForum = {
  group: {
    id: number;
    name: string;
    course: string;
    description?: string;
    ownerId: number | null;
  };
  members: ForumMember[];
  messages: ForumMessage[];
  currentUserId: number;
};
