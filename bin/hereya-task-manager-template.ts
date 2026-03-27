#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib/core';
import { HereyaTaskManagerTemplateStack } from '../lib/hereya-task-manager-template-stack';

const app = new cdk.App();
new HereyaTaskManagerTemplateStack(app, process.env.STACK_NAME!, {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
});
