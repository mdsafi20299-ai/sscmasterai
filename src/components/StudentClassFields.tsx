import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STUDENT_CLASSES } from "@/lib/studentClass";

export default function StudentClassFields({ studentClass, roll, onClassChange, onRollChange, classLocked = false }: {
  studentClass: string; roll: string; onClassChange: (value: string) => void; onRollChange: (value: string) => void; classLocked?: boolean;
}) {
  return <>
    <div className="space-y-1.5"><label htmlFor="student-class" className="sr-only">Class</label>
      <Select value={studentClass} onValueChange={onClassChange} disabled={classLocked}><SelectTrigger id="student-class"><SelectValue placeholder="Select Class" /></SelectTrigger>
        <SelectContent>{STUDENT_CLASSES.map((value) => <SelectItem key={value} value={String(value)}>Class {value}</SelectItem>)}</SelectContent>
      </Select>
      {classLocked && <p className="text-[10px] leading-relaxed text-muted-foreground">Class নিরাপত্তার জন্য বন্ধ। ভুল হলে Admin-এর সাথে যোগাযোগ করো।</p>}
    </div>
    <div className="space-y-1.5"><label htmlFor="student-roll" className="sr-only">Roll</label>
      <Input id="student-roll" inputMode="numeric" value={roll} onChange={(event) => onRollChange(event.target.value)} placeholder="Roll Number" />
    </div>
  </>;
}
