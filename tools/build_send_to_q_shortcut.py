import plistlib, uuid
U=lambda: str(uuid.uuid4()).upper()
API='https://kapgnbypoxkmzjwmwtzn.supabase.co/functions/v1/q-api/captures'
OBJ='￼'
def out(u,name): return {'OutputUUID':u,'OutputName':name,'Type':'ActionOutput'}
def att(v): return {'Value':v,'WFSerializationType':'WFTextTokenAttachment'}
def tok(s, atts=None): return {'Value':{'string':s,'attachmentsByRange':atts or {}},'WFSerializationType':'WFTextTokenString'}
INPUT={'Type':'ExtensionInput'}
key_u = U()
def post():
    # One upload with both fields: `text` carries a shared link or text, `file` a shared image. Q keeps real images
    # and ignores anything else in `file` (a shared web page arrives there as HTML), so no If/Otherwise is needed.
    headers={'Value':{'WFDictionaryFieldValueItems':[{'WFItemType':0,'WFKey':tok('Authorization'),
              'WFValue':tok('Bearer '+OBJ,{'{7, 1}':out(key_u,'Text')})}]},'WFSerializationType':'WFDictionaryFieldValue'}
    text={'WFItemType':0,'WFKey':tok('text'),'WFValue':tok(OBJ,{'{0, 1}':INPUT})}
    # A file value must be wrapped as a token-attachment parameter state, or Shortcuts asserts on import.
    file={'WFItemType':5,'WFKey':tok('file'),'WFValue':{'Value':att(INPUT),'WFSerializationType':'WFTokenAttachmentParameterState'}}
    return {'WFWorkflowActionIdentifier':'is.workflow.actions.downloadurl','WFWorkflowActionParameters':{
        'UUID':U(),'WFURL':API,'WFHTTPMethod':'POST','ShowHeaders':True,'WFHTTPHeaders':headers,
        'WFHTTPBodyType':'Form','WFFormValues':{'Value':{'WFDictionaryFieldValueItems':[text,file]},'WFSerializationType':'WFDictionaryFieldValue'}}}
actions=[
 {'WFWorkflowActionIdentifier':'is.workflow.actions.gettext','WFWorkflowActionParameters':{'UUID':key_u,'WFTextActionText':'PASTE_YOUR_KEY'}},
 post(),
 {'WFWorkflowActionIdentifier':'is.workflow.actions.notification','WFWorkflowActionParameters':{'WFNotificationActionTitle':'Sent to Q','WFNotificationActionBody':"It'll be in your pile after the next run.",'WFNotificationActionSound':False}},
]
wf={'WFWorkflowActions':actions,'WFWorkflowClientVersion':'2302.0.4','WFWorkflowMinimumClientVersion':900,'WFWorkflowMinimumClientVersionString':'900',
 'WFWorkflowHasShortcutInputVariables':True,'WFWorkflowHasOutputFallback':False,
 'WFWorkflowIcon':{'WFWorkflowIconStartColor':463140863,'WFWorkflowIconGlyphNumber':59511},
 'WFWorkflowImportQuestions':[{'ActionIndex':0,'Category':'Parameter','DefaultValue':'','ParameterKey':'WFTextActionText',
   'Text':'Paste your Q key. Make it in Q: Settings, Add from your phone, Make a key, Copy key.'}],
 'WFWorkflowInputContentItemClasses':['WFImageContentItem','WFURLContentItem','WFStringContentItem','WFSafariWebPageContentItem'],'WFWorkflowOutputContentItemClasses':[],
 'WFWorkflowTypes':['ActionExtension'],'WFQuickActionSurfaces':[],'WFWorkflowNoInputBehavior':{'Name':'WFWorkflowNoInputBehaviorAskForInput','Parameters':{'ItemClass':'WFImageContentItem'}}}
plistlib.dump(wf,open('Send to Q.shortcut','wb'),fmt=plistlib.FMT_BINARY)
print('ok')
