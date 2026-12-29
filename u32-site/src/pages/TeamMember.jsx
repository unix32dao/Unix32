import React, { memo } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

const TeamMember = ({ member }) => {
  const { t } = useTranslation();

  const getTagline = (role) => {
    switch (role) {
      case t('team_founder'): return t('tagline_founder');
      case t('team_developers'): return t('tagline_developers');
      case t('team_managers'): return t('tagline_managers');
      case t('team_innovators'): return t('tagline_innovators');
      case t('team_market'): return t('tagline_market');
      case t('team_partnerships'): return t('tagline_partnerships');
      default: return t('tagline_default');
    }
  };

  return (
    <article
      className="relative p-6 border rounded-lg gradient-to-br from-gray-800 to-gray-300 hover:scale-105 transform transition-all duration-300 shadow-md hover:shadow-xl"
      aria-label={`Team member: ${member.name}, ${member.role}`}
    >
      <span className="absolute top-2 right-2 w-3 h-3 bg-cyan-400 rounded-full animate-pulse" />
      <div className="flex items-center space-x-4">
        <div>
          <h3 className="font-bold text-black-300 text-lg flex items-center">
            {member.name}{' '}
            <span className="text-sm text-black-400">— {member.role}</span>
          </h3>
          <p className="text-black-200 text-sm mt-1">{member.bio}</p>
        </div>
      </div>
      <blockquote className="mt-4 text-black-400 text-xs italic flex items-center">
        {getTagline(member.role)}
      </blockquote>
    </article>
  );
};

TeamMember.propTypes = {
  member: PropTypes.shape({
    name: PropTypes.string.isRequired,
    role: PropTypes.string.isRequired,
    bio: PropTypes.string.isRequired,
  }).isRequired,
};

export default memo(TeamMember);