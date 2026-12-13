from fetch import *
def additional():
 w,s,e,n=bounds(extent.buffer(50))
 retrieve(soda+'/resource/gthc-hcne.geojson',cache/'land.json',{'$limit':10})
 retrieve('https://data.ny.gov/resource/i9wp-a4ja.json',cache/'subway.json',{'$limit':4000})
 for key,na,sel in [
 ('pkdm-hqz6','certificates','bin,house_no,street_name,job_type,c_of_o_status,c_of_o_issuance_date'),
 ('rbx6-tga4','permits','bin,house_no,street_name,work_type,issued_date,permit_status'),
 ('bs8b-p36w','dob','bin_number,house_number,street_name,job_type,issue_type,c_o_issue_date')]:
  meta=retrieve(soda+'/api/views/'+key+'.json',cache/(key+'.metadata.json'))
  cols={c['fieldName']:c['dataTypeName'] for c in meta['columns']}
  q="'" if cols['latitude']=='text' else ""
  t={'certificates':'c_of_o_issuance_date','dob':'c_o_issue_date','permits':'issued_date'}[na]
  cond=f"latitude between {q}{s}{q} and {q}{n}{q} and longitude between {q}{w}{q} and {q}{e}{q}"
  if q:cond=f"latitude between '{s}' and '{n}' and longitude between '{e}' and '{w}'"
  print(na,cols['latitude'],cols[t],flush=True)
  if cols[t]!='text':cond+=f" AND {t} >= '2022-01-01T00:00:00'"
  dat=retrieve(soda+'/resource/'+key+'.json',cache/(na+'.json'),{'$select':sel,'$where':cond,'$limit':50000,'$order':t+' DESC'})
  print(na,len(dat),dat[:1],flush=True)
if __name__=='__main__':additional()
