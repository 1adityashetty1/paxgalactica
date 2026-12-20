/**
 * What a campaign may be called: letters, digits, dot, dash and underscore, and
 * not starting with a dot. It becomes a file name under `saves/`, so it must
 * not climb out of the directory, and a dotfile there is not a campaign — the
 * saves list leaves hidden files out.
 */
export const CAMPAIGN_NAME = /^[\w-][\w.-]*$/;

export const isCampaignName = (name: string): boolean => CAMPAIGN_NAME.test(name);
