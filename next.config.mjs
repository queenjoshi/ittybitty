export default {
  async redirects(){
    return [
      {source:'/hall-of-fame',destination:'/vault',permanent:true},
      {source:'/my-itties',destination:'/inventory',permanent:true},
      {source:'/expansion',destination:'/expansions',permanent:true},
    ];
  },
  serverExternalPackages:['@napi-rs/canvas'],
  outputFileTracingIncludes:{'/share/*/image':['./public/itty/itty-bitty-logo.png']},
};
