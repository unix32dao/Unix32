import { useTranslation } from 'react-i18next';
import { useMemo } from 'react';

export const useWhitepaperSections = () => {
  const { t } = useTranslation();

  return useMemo(() => [
    {
      id: 'introduction',
      title: t('whitepapersubTitleIntroduction') || '',
      subSections: [
        {
          subTitle: t('whitepapersubTitleIntroduction') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentIntroduction') || ''
            },
            {
              type: 'text',
              content: t('whitepapersubContentIntroduction2') || ''
            },
            {
              type: 'text',
              content: t('whitepapersubContentIntroduction3') || ''
            }
          ]
        }
      ]
    },
    {
      id: 'u32-details',
      title: t('whitepapersubTitleU32Details') || '',
      subSections: [
        {
          subTitle: t('whitepapersubTitleTokenOverview') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentTokenOverview') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperTokenOverviewName') || '',
                t('whitepaperTokenOverviewSupply') || '',
                t('whitepaperTokenOverviewDecimals') || '',
                t('whitepaperTokenOverviewBlockchain') || ''
              ]
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleTokenDistribution') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentTokenDistribution') || ''
            },
            {
              type: 'table',
              headers: [t('whitepaperCategory') || '', t('whitepaperPercentage') || '', t('whitepaperTotalTokens') || '', t('whitepaperVestingSchedule') || '', t('whitepaperMonthlyRelease') || ''],
              data: [
                [t('allocLP') || '', '50%', '1,073,741,824 U32', t('allocLPNote') || '', '—'],
                [t('allocCommunity') || '', '35%', '751,619,276 U32', t('allocCommunityNote') || '', '—'],
                [t('allocEcosystem') || '', '13%', '279,172,874 U32', t('allocEcosystemNote') || '', '—'],
                [t('allocOps') || '', '2%', '42,949,673 U32', t('allocOpsNote') || '', '—'],
                [t('allocTeam') || '', '0%', '0 U32', t('allocTeamNote') || '', '—']
              ]
            },
            {
              type: 'text',
              content: t('whitepapersubContentTokenDistribution2') || ''
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleSalesMechanism') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentSalesMechanism') || ''
            },
            {
              type: 'text',
              content: t('whitepapersubContentSalesMechanism2') || ''
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleIncentives') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentIncentives') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperIncentiveAirdrop') || '',
                t('whitepaperIncentiveGovernance') || '',
                t('whitepaperIncentiveStaking') || '',
                t('whitepaperIncentiveReferral') || '',
                t('whitepaperIncentiveCheckIn') || '',
                t('whitepaperIncentiveAirdrops') || ''
              ]
            },
            {
              type: 'text',
              content: t('whitepapersubContentIncentives2') || ''
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleTaxMechanism') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentTaxMechanism') || ''
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleScarcity') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentScarcity') || ''
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleTokenUses') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentTokenUses') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperTokenUseGovernance') || '',
                t('whitepaperTokenUseTrading') || '',
                t('whitepaperTokenUseDividends') || '',
                t('whitepaperTokenUseNFTs') || '',
                t('whitepaperTokenUseStaking') || '',
                t('whitepaperTokenUseSocialImpact') || ''
              ]
            },
            {
              type: 'text',
              content: t('whitepapersubContentTokenUses2') || ''
            }
          ]
        }
      ]
    },
    {
      id: 'technical-architecture',
      title: t('whitepapersubTitleTechnicalArchitecture') || '',
      subSections: [
        {
          subTitle: t('whitepapersubTitleKeyFunctions') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentKeyFunctions') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperKeyFunctionDynamicPricing') || '',
                t('whitepaperKeyFunctionAirdrop') || '',
                t('whitepaperKeyFunctionVesting') || '',
                t('whitepaperKeyFunctionGovernance') || '',
                t('whitepaperKeyFunctionStakingNFTs') || ''
              ]
            },
            {
              type: 'text',
              content: t('whitepapersubContentKeyFunctions2') || ''
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleTransparencyCommitment') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentTransparencyCommitment') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperTransparencyOnChain') || '',
                t('whitepaperTransparencyDashboard') || '',
                t('whitepaperTransparencyMultiSig') || '',
                t('whitepaperTransparencyGovernance') || ''
              ]
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleSecurityMeasures') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentSecurityMeasures') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperSecurityReentrancy') || '',
                t('whitepaperSecuritySafeMath') || '',
                t('whitepaperSecurityMultiSig') || '',
                t('whitepaperSecurityTimeLocks') || '',
                t('whitepaperSecurityAudits') || ''
              ]
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleTechnicalDocumentation') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentTechnicalDocumentation') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperDocSmartContract') || '',
                t('whitepaperDocUnixTimestamp') || '',
                t('whitepaperDocAPIs') || '',
                t('whitepaperDocDataStructures') || ''
              ]
            },
            {
              type: 'text',
              content: t('whitepapersubContentTechnicalDocumentation2') || ''
            }
          ]
        }
      ]
    },
    {
      id: 'governance-process',
      title: t('whitepapersubTitleGovernanceProcess') || '',
      subSections: [
        {
          subTitle: t('whitepapersubTitleCoreConcept') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentCoreConcept') || ''
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleHolderBenefits') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentHolderBenefits') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperHolderBenefitGovernance') || '',
                t('whitepaperHolderBenefitDividends') || '',
                t('whitepaperHolderBenefitStaking') || '',
                t('whitepaperHolderBenefitNFTs') || '',
                t('whitepaperHolderBenefitExclusive') || '',
                t('whitepaperHolderBenefitSocialImpact') || ''
              ]
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleUserGuides') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentUserGuidesdec') || ''
            },
            {
              type: 'subtitle',
              content: t('whitepapersubContentUserGuidessub1') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperUserGuideClaimStep1') || '',
                t('whitepaperUserGuideClaimStep2') || '',
                t('whitepaperUserGuideClaimStep3') || '',
                t('whitepaperUserGuideClaimStep4') || ''
              ]
            },
            {
              type: 'subtitle',
              content: t('whitepapersubContentUserGuidessub2') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperUserGuideCommunityCheckIn') || '',
                t('whitepaperUserGuideCommunityAirdrops') || '',
                t('whitepaperUserGuideCommunityStaking') || ''
              ]
            },
            {
              type: 'subtitle',
              content: t('whitepapersubContentUserGuidessub3') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperUserGuideVotingRights') || '',
                t('whitepaperUserGuideVotingPortal') || ''
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'roadmap',
      title: t('whitepapersubTitleRoadmap') || '',
      subSections: [
        {
          subTitle: t('whitepapersubTitleShortTerm') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentShortTerm') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperShortTermDeployContract') || '',
                t('whitepaperShortTermPublicSale') || '',
                t('whitepaperShortTermCommunityChannels') || '',
                t('whitepaperShortTermPrototypes') || '',
                t('whitepaperShortTermDocumentation') || ''
              ]
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleMidTerm') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentMidTerm') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperMidTermStakingNFTs') || '',
                t('whitepaperMidTermUseCases') || '',
                t('whitepaperMidTermCrossChain') || '',
                t('whitepaperMidTermAudits') || '',
                t('whitepaperMidTermDAOTransition') || ''
              ]
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleLongTerm') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentLongTerm') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperLongTermGlobalDAO') || '',
                t('whitepaperLongTermApplications') || '',
                t('whitepaperLongTermPartnerships') || '',
                t('whitepaperLongTermAdvancedFeatures') || ''
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'risks-and-mitigations',
      title: t('whitepapersubTitleRisksAndMitigations') || '',
      subSections: [
        {
          subTitle: t('whitepapersubTitleRisks') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentRisks') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperRiskMarketVolatility') || '',
                t('whitepaperRiskContractVulnerabilities') || '',
                t('whitepaperRiskGovernanceImbalance') || '',
                t('whitepaperRiskNetworkCongestion') || '',
                t('whitepaperRiskRegulatoryUncertainty') || ''
              ]
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleMitigations') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentMitigations') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperMitigationMarketVolatility') || '',
                t('whitepaperMitigationContractSecurity') || '',
                t('whitepaperMitigationGovernance') || '',
                t('whitepaperMitigationNetworkIssues') || '',
                t('whitepaperMitigationRegulatoryCompliance') || ''
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'community-participation',
      title: t('whitepapersubTitleCommunityParticipation') || '',
      subSections: [
        {
          subTitle: t('whitepapersubTitleSupportUs') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentSupportUs') || ''
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleGovernanceAndTransparency') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentGovernanceAndTransparency') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperGovernanceVoting') || '',
                t('whitepaperGovernanceTransparency') || '',
                t('whitepaperGovernanceMultiSig') || '',
                t('whitepaperGovernanceDashboard') || ''
              ]
            }
          ]
        },
        {
          subTitle: t('whitepapersubTitleDeveloperAndFeedback') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentDeveloperAndFeedback') || ''
            },
            {
              type: 'list',
              items: [
                t('whitepaperDeveloperDocsAPIs') || '',
                t('whitepaperDeveloperFeedback') || '',
                t('whitepaperDeveloperTransparencyReports') || ''
              ]
            },
            {
              type: 'text',
              content: t('whitepapersubContentDeveloperAndFeedback2') || ''
            }
          ]
        }
      ]
    },
    {
      id: 'contract-details',
      title: t('whitepapersubTitleContractDetails') || '',
      subSections: [
        {
          subTitle: t('whitepapersubTitleContractAddresses') || '',
          subContent: [
            {
              type: 'component',
              content: 'ContractAddresses'  
            }
          ]
        }
      ]
    },
    {
      id: 'conclusion',
      title: t('whitepapersubTitleConclusion') || '',
      subSections: [
        {
          subTitle: t('whitepapersubTitleCommitment') || '',
          subContent: [
            {
              type: 'text',
              content: t('whitepapersubContentCommitment') || ''
            }
          ]
        }
      ]
    }
  ], [t]);  
};