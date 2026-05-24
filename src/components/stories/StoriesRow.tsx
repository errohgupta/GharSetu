"use client";

import { motion } from "framer-motion";
import { staggerContainer, staggerItem } from "@/lib/motion";
import type { Story, StoryGroup } from "@/types";
import StoryCircle from "./StoryCircle";

interface StoriesRowProps {
  storyGroups: StoryGroup[];
  ownStories: Story[];
  onViewStory: (userId: string) => void;
  onCreateStory: () => void;
  loading?: boolean;
}

const MAX_STORIES = 2;

export default function StoriesRow({
  storyGroups,
  ownStories,
  onViewStory,
  onCreateStory,
  loading = false,
}: StoriesRowProps) {
  const hasOwnStories = ownStories.length > 0;
  const canAddMore = ownStories.length < MAX_STORIES;

  if (loading) {
    return (
      <div className="flex items-start gap-3 overflow-x-auto scrollbar-hide px-4 py-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex flex-col items-center gap-1.5 min-w-[64px] shrink-0">
            <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-gray-800 animate-pulse" />
            <div className="w-10 h-2.5 rounded bg-gray-200 dark:bg-gray-800 animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  // Filter out own stories from groups (they're shown via ownStories)
  const otherGroups = storyGroups.filter(
    (g) => !ownStories.some((s) => s.userId === g.userId)
  );

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="flex items-start gap-3 overflow-x-auto scrollbar-hide snap-x px-4 py-3"
    >
      {/* Own story circle — always show */}
      <motion.div variants={staggerItem} className="snap-start shrink-0">
        <StoryCircle
          name="You"
          hasUnviewed={false}
          hasStory={hasOwnStories}
          isOwn
          canAddMore={canAddMore}
          onAddStory={onCreateStory}
          onClick={hasOwnStories ? () => onViewStory("me") : onCreateStory}
        />
      </motion.div>

      {/* Other users' story circles */}
      {otherGroups.map((group) => (
        <motion.div
          key={group.userId}
          variants={staggerItem}
          className="snap-start shrink-0"
        >
          <StoryCircle
            name={group.userName}
            avatar={group.userAvatar}
            hasUnviewed={group.hasUnviewed}
            isOwn={false}
            onClick={() => onViewStory(group.userId)}
          />
        </motion.div>
      ))}
    </motion.div>
  );
}
