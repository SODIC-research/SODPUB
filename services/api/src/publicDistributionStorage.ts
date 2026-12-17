import { distributionHttpUrl, distributionObjectKey, distributionPublicUrl, isPublicDistributionTarget } from '@sodpub/core';
/** Private trusted configuration; credentials must not enter a preview or receipt. */
export const publicDistributionConfiguration = () => ({ endpoint: process.env.S3_ENDPOINT?.trim() ?? '', region: process.env.S3_REGION?.trim() || 'us-east-1',
  accessKeyId: process.env.S3_ACCESS_KEY_ID?.trim() ?? '', secretAccessKey: process.env.S3_SECRET_ACCESS_KEY?.trim() ?? '',
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== 'false', bucket: process.env.S3_DISTRIBUTION_BUCKET?.trim() ?? '',
  prefix: process.env.S3_DISTRIBUTION_PREFIX?.trim() ?? 'sodpub', publicBaseUrl: process.env.S3_DISTRIBUTION_PUBLIC_BASE_URL?.trim().replace(/\/+$/, '') ?? '' });
export function publicDistributionTarget(settings: ReturnType<typeof publicDistributionConfiguration>, jobId:string, sha256:string, filename:'dataset.csv'|'instances.ttl'='dataset.csv') {
  const key=distributionObjectKey(settings.prefix,jobId,sha256,filename);
  const target={endpoint:settings.endpoint,bucket:settings.bucket,region:settings.region,forcePathStyle:settings.forcePathStyle,prefix:settings.prefix,publicBaseUrl:settings.publicBaseUrl,key,
    publicUrl:distributionHttpUrl(settings.publicBaseUrl)?distributionPublicUrl(settings.publicBaseUrl,key):''};
  return target.bucket!==process.env.S3_BUCKET?.trim()&&isPublicDistributionTarget(target,jobId,sha256,filename)?target:null;
}
