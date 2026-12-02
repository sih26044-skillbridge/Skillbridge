import React from 'react';
import {
  Bell,
  Briefcase,
  Building2,
  CheckCircle2,
  FileText,
  Send,
  Sparkles,
  UserPlus,
} from 'lucide-react';

const notificationIcons = {
  application_submitted: Send,
  application_status: CheckCircle2,
  application_withdrawn: Briefcase,
  job_match: Sparkles,
  resume_parsed: FileText,
  admin_student_registered: UserPlus,
  admin_recruiter_registered: Building2,
  admin_job_posted: Briefcase,
  admin_application_activity: FileText,
  send: Send,
  briefcase: Briefcase,
  sparkles: Sparkles,
  filetext: FileText,
  clock: CheckCircle2,
  bell: Bell,
};

export const NotificationIcon = ({ type, icon, className }) => {
  const Icon = notificationIcons[type] || notificationIcons[icon] || Bell;
  return <Icon className={className} aria-hidden="true" />;
};
