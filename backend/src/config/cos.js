const COS = require('cos-nodejs-sdk-v5');
require('dotenv').config();

const cos = new COS({
  SecretId: process.env.COS_SECRET_ID,
  SecretKey: process.env.COS_SECRET_KEY
});

const cosConfig = {
  Bucket: process.env.COS_BUCKET,
  Region: process.env.COS_REGION,
  BaseUrl: process.env.COS_BASE_URL
};

module.exports = { cos, cosConfig };
