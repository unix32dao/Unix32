import React from 'react';
import { useTranslation } from 'react-i18next';
import TeamMember from './TeamMember';

function TeamMembersList() {
  const { t } = useTranslation();

  const team = [
    { name: t('anonymousFounder'), role: t('team_founder'), bio: t('team_founder_bio') },
    { name: t('communityDevelopers'), role: t('team_developers'), bio: t('team_developers_bio') },
    { name: t('communityManagers'), role: t('team_managers'), bio: t('team_managers_bio') },
    { name: t('communityInnovators'), role: t('team_innovators'), bio: t('team_innovators_bio') },
    { name: t('marketStrategists'), role: t('team_market'), bio: t('team_market_bio') },
    { name: t('partnershipCoordinators'), role: t('team_partnerships'), bio: t('team_partnerships_bio') },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-black-300">
      {team.map((member, index) => (
        <TeamMember key={index} member={member} />
      ))}
    </div>
  );
}

export default TeamMembersList;