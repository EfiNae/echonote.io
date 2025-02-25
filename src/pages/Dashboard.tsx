
import { useState } from "react";
import { useNotes } from "@/hooks/useNotes";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { Dialog, DialogTrigger, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  PlusIcon,
  FileIcon,
  MicIcon,
  PinIcon,
  TrashIcon,
} from "lucide-react";

export default function Dashboard() {
  const { checkSession } = useSupabaseAuth();
  const [selectedGroupId, setSelectedGroupId] = useState<string>();
  const { notes, groups, usageStats, isLoading, createNote, deleteNote } = useNotes(selectedGroupId);
  const [searchTerm, setSearchTerm] = useState("");

  // Filter notes based on search term
  const filteredNotes = notes?.filter(note => 
    note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    note.content?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const wordsProgress = (usageStats?.words_used / usageStats?.words_limit) * 100;
  const recordingsProgress = (usageStats?.recordings_used / usageStats?.recordings_limit) * 100;

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header with Usage Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Words Used</CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={wordsProgress} className="mb-2" />
            <p className="text-sm text-muted-foreground">
              {usageStats?.words_used} / {usageStats?.words_limit}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recordings</CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={recordingsProgress} className="mb-2" />
            <p className="text-sm text-muted-foreground">
              {usageStats?.recordings_used} / {usageStats?.recordings_limit}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Actions */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <Input
          placeholder="Search notes..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="md:w-96"
        />
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <PlusIcon className="w-4 h-4 mr-2" />
              New Note
            </Button>
          </DialogTrigger>
          <DialogContent>
            {/* New Note Form */}
            <div className="grid gap-4 py-4">
              <h2 className="text-lg font-semibold">Create New Note</h2>
              <div className="grid grid-cols-2 gap-4">
                <Button
                  variant="outline"
                  className="h-24"
                  onClick={() => createNote({ title: "New Recording", type: "audio" })}
                >
                  <div className="flex flex-col items-center gap-2">
                    <MicIcon className="w-6 h-6" />
                    <span>Record Audio</span>
                  </div>
                </Button>
                <Button
                  variant="outline"
                  className="h-24"
                  onClick={() => createNote({ title: "New Document", type: "doc" })}
                >
                  <div className="flex flex-col items-center gap-2">
                    <FileIcon className="w-6 h-6" />
                    <span>Upload Document</span>
                  </div>
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Groups and Notes Grid */}
      <div className="grid gap-6 md:grid-cols-12">
        {/* Groups Sidebar */}
        <div className="md:col-span-3">
          <div className="space-y-2">
            <Button
              variant={!selectedGroupId ? "secondary" : "outline"}
              className="w-full justify-start"
              onClick={() => setSelectedGroupId(undefined)}
            >
              All Notes
            </Button>
            {groups?.map((group) => (
              <Button
                key={group.id}
                variant={selectedGroupId === group.id ? "secondary" : "outline"}
                className={`w-full justify-start ${group.color}`}
                onClick={() => setSelectedGroupId(group.id)}
              >
                {group.name}
              </Button>
            ))}
          </div>
        </div>

        {/* Notes Grid */}
        <div className="md:col-span-9">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredNotes?.map((note) => (
              <Card key={note.id} className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-2"
                  onClick={() => deleteNote(note.id)}
                >
                  <TrashIcon className="w-4 h-4" />
                </Button>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {note.type === 'audio' ? (
                      <MicIcon className="w-4 h-4" />
                    ) : (
                      <FileIcon className="w-4 h-4" />
                    )}
                    {note.title}
                    {note.pinned && <PinIcon className="w-4 h-4" />}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {note.summary || note.content || "No content"}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
