import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Text } from "lucide-react";
import { useState, useEffect, useRef } from "react";

type User = {
  walletAddress: string;
  username: string | null;
};

type TaggedUser = {
  walletAddress: string;
  displayName: string;
};

export function PostComment({
  handleSocialActions,
}: {
  handleSocialActions: (
    type: string,
    comment?: string,
    taggedUsers?: string[]
  ) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [cursorPosition, setCursorPosition] = useState(0);
  const [taggedUsers, setTaggedUsers] = useState<TaggedUser[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      if (searchQuery.length < 1) {
        setUsers([]);
        return;
      }

      try {
        const response = await fetch(
          `/api/user-search?query=${encodeURIComponent(searchQuery)}`
        );
        if (response.ok) {
          const data = await response.json();
          setUsers(data);
        }
      } catch (error) {
        console.error("Error fetching users:", error);
      }
    };

    const debounce = setTimeout(fetchUsers, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const position = e.target.selectionStart || 0;
    setComment(value);
    setCursorPosition(position);

    // Check if user is typing @ and show suggestions
    const textBeforeCursor = value.slice(0, position);
    const lastAtSymbol = textBeforeCursor.lastIndexOf("@");

    if (lastAtSymbol !== -1) {
      const textAfterAt = textBeforeCursor.slice(lastAtSymbol + 1);
      // Only show suggestions if there's no space after @
      if (!textAfterAt.includes(" ")) {
        setSearchQuery(textAfterAt);
        setShowSuggestions(true);
        return;
      }
    }

    setShowSuggestions(false);
  };

  const handleUserSelect = (user: User) => {
    const textBeforeCursor = comment.slice(0, cursorPosition);
    const lastAtSymbol = textBeforeCursor.lastIndexOf("@");
    const textAfterCursor = comment.slice(cursorPosition);

    const displayName =
      user.username ||
      user.walletAddress.slice(0, 6) + "..." + user.walletAddress.slice(-4);
    const beforeAt = comment.slice(0, lastAtSymbol);
    const newComment = beforeAt + "@" + displayName + " " + textAfterCursor;

    setComment(newComment);
    setShowSuggestions(false);

    // Add to tagged users if not already tagged
    if (!taggedUsers.find((u) => u.walletAddress === user.walletAddress)) {
      setTaggedUsers([
        ...taggedUsers,
        { walletAddress: user.walletAddress, displayName },
      ]);
    }

    // Focus back on input
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        const newPosition = lastAtSymbol + displayName.length + 2;
        inputRef.current.setSelectionRange(newPosition, newPosition);
      }
    }, 0);
  };

  const handleSubmit = async () => {
    if (!comment.trim()) return;
    try {
      await Promise.resolve(
        handleSocialActions(
          "comment",
          comment,
          taggedUsers.map((u) => u.walletAddress)
        )
      );
      setOpen(false);
      setComment("");
      setTaggedUsers([]);
    } catch {
      // Toast shown by parent
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="flex items-center gap-2 text-muted-foreground">
          <Text className="size-4 md:size-5" />
          <span className="text-xs md:text-base">Comment</span>
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] ">
        <DialogHeader>
          <DialogTitle>Post Comment</DialogTitle>
        </DialogHeader>
        <div className="relative">
          <Input
            ref={inputRef}
            id="comment"
            className="border border-gray-500"
            onChange={handleInputChange}
            value={comment}
            placeholder="Type @ to mention a user..."
          />
          {showSuggestions && users.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-background border border-gray-500 rounded-md shadow-lg max-h-48 overflow-y-auto">
              {users.map((user) => (
                <button
                  key={user.walletAddress}
                  className="w-full px-4 py-2 text-left hover:bg-muted text-sm"
                  onClick={() => handleUserSelect(user)}
                  type="button"
                >
                  <div className="font-semibold">
                    {user.username || "No username"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {user.walletAddress.slice(0, 6)}...
                    {user.walletAddress.slice(-4)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
        {taggedUsers.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {taggedUsers.map((user) => (
              <div
                key={user.walletAddress}
                className="text-xs bg-muted px-2 py-1 rounded-full flex items-center gap-1"
              >
                <span>@{user.displayName}</span>
                <button
                  onClick={() =>
                    setTaggedUsers(
                      taggedUsers.filter(
                        (u) => u.walletAddress !== user.walletAddress
                      )
                    )
                  }
                  className="text-muted-foreground hover:text-foreground"
                  type="button"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <DialogFooter>
          <div className="flex justify-end w-full">
            <Button type="submit" onClick={handleSubmit}>
              Comment
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
